import assert from 'node:assert/strict';
import { LEVELS } from '../js/levels.js';
import { Player } from '../js/player.js';
import { MechanismNetwork } from '../js/mechanisms.js';
import { WaterSystem } from '../js/water.js';
import { PredatorSystem } from '../js/predator.js';
import { updatePlatforms } from '../js/tiles.js';
import { distance } from '../js/collision.js';

function simulateHold(network, water, mechId, seconds, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const res = network.rotate(mechId, 3.5 * dt, dt);
    water.applyMechanismDeltas(res.affected);
  }
}

// 1. Verify Level 1 solvability & reachability
{
  const l1 = LEVELS[0];
  const player = new Player(l1.spawn.x, l1.spawn.y);
  const net = new MechanismNetwork(l1.mechanisms);
  const water = new WaterSystem(l1.parcels);

  const m1 = net.getMechanism('M1');
  assert.ok(distance(player.centerX, player.centerY, m1.x, m1.y) <= 150, 'M1 must be in reach from L1 spawn');

  simulateHold(net, water, 'M1', 3.0);
  assert.ok(water.parcels[0].progress >= 0.47, `L1 parcel should reach mid-basin, got ${water.parcels[0].progress}`);
  assert.equal(water.allDelivered(), false, 'L1 parcel should require M2 pigment shift to finish');

  net.shiftPigment('M2'); // yellow -> magenta
  assert.equal(net.getMechanism('M2').pigment, 'magenta');
  simulateHold(net, water, 'M2', 3.5);
  assert.equal(water.allDelivered(), true, 'L1 parcel must deliver to upper cistern');
}

// 2. Verify Level 2 Twin Cisterns solvability
{
  const l2 = LEVELS[1];
  const net = new MechanismNetwork(l2.mechanisms);
  const water = new WaterSystem(l2.parcels);

  net.shiftPigment('M1'); // yellow -> cyan
  simulateHold(net, water, 'M1', 3.0);
  assert.ok(water.parcels[0].progress >= 0.51, 'L2 West parcel should lift halfway');

  net.shiftPigment('M2'); // cyan -> magenta
  simulateHold(net, water, 'M2', 3.0);
  assert.equal(water.parcels[0].delivered, true, 'L2 West parcel should deliver to Moon Cistern');
  assert.equal(water.allDelivered(), false, 'L2 must not win until BOTH parcels are delivered');

  net.shiftPigment('M4'); // cyan -> violet
  simulateHold(net, water, 'M4', 3.0);
  assert.ok(water.parcels[1].progress >= 0.51, 'L2 East parcel should lift halfway');

  net.shiftPigment('M2'); // magenta -> violet
  simulateHold(net, water, 'M2', 3.0);
  assert.equal(water.parcels[1].delivered, true, 'L2 East parcel should deliver to Solar Cistern');
  assert.equal(water.allDelivered(), true, 'L2 must win once BOTH parcels are delivered');
}

// 3. Verify 2-second unstable floor tile collapse & non-solid state
{
  const l2 = LEVELS[1];
  const platforms = l2.platforms.map((p) => ({
    ...p,
    triggered: false,
    collapsed: false,
    timer: p.crumbleDuration ?? 2.0,
    respawnTimer: 0,
    lastCrackStep: 4,
  }));
  const tile = platforms.find((p) => p.unstable);
  const player = new Player(tile.x + 20, tile.y - 46);
  const idleControls = { moveX: 0, jumpHeld: false, jumpPressed: false };

  // Step onto tile for 1.8 seconds
  for (let i = 0; i < 108; i++) {
    const ev = player.update(1 / 60, idleControls, platforms, 1280);
    updatePlatforms(platforms, ev.standingPlatform, player, 1 / 60);
  }
  assert.equal(tile.triggered, true, 'Unstable tile should be triggered');
  assert.equal(tile.collapsed, false, 'Unstable tile should NOT collapse before 2.0s');
  assert.equal(player.grounded, true, 'Player should still stand on tile before 2.0s');

  // Advance another 0.3s (total 2.1s > 2.0s)
  for (let i = 0; i < 18; i++) {
    const ev = player.update(1 / 60, idleControls, platforms, 1280);
    updatePlatforms(platforms, ev.standingPlatform, player, 1 / 60);
  }
  assert.equal(tile.collapsed, true, 'Unstable tile MUST collapse at 2.0s');

  // Verify collapsed tile is no longer solid (player falls through)
  for (let i = 0; i < 15; i++) {
    player.update(1 / 60, idleControls, platforms, 1280);
  }
  assert.equal(player.grounded, false, 'Collapsed tile must not remain solid');
  assert.ok(player.y > tile.y, 'Player must fall past collapsed tile');
}

// 4. Verify Predator threat reaching 100% triggers lose
{
  const pred = new PredatorSystem(LEVELS[1].predator);
  let lost = false;
  for (let i = 0; i < 120; i++) {
    const res = pred.update(1.0, { centerX: 500, centerY: 400 }, { activelyLifting: false, playerIdleTime: 10 });
    if (res.triggeredLose) {
      lost = true;
      break;
    }
  }
  assert.equal(lost, true, 'Predator reaching 100% threat must trigger lose condition');
}

console.log('ALL MECHANICS & LEVEL SOLVABILITY TESTS PASSED');

