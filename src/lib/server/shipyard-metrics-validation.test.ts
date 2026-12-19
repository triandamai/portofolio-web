import assert from 'node:assert/strict';
import test from 'node:test';
import { parseShipyardMetricPayload } from './shipyard-metrics-validation.ts';

test('parseShipyardMetricPayload accepts valid fresh_install payload', () => {
  const res = parseShipyardMetricPayload({
    install_id: '550e8400-e29b-41d4-a716-446655440000',
    install_type: 'fresh_install',
    status: 'succeeded',
    version: '0.0.54',
    os_id: 'ubuntu',
    os_version: '24.04',
    arch: 'x86_64',
    step: 'completed',
    exit_code: 0,
    error_message: ''
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.data, {
      install_id: '550e8400-e29b-41d4-a716-446655440000',
      install_type: 'fresh_install',
      status: 'succeeded',
      version: '0.0.54',
      os_id: 'ubuntu',
      os_version: '24.04',
      arch: 'x86_64',
      step: 'completed',
      exit_code: 0,
      error_message: null
    });
  }
});

test('parseShipyardMetricPayload converts empty strings to null and caps lengths', () => {
  const res = parseShipyardMetricPayload({
    install_id: 'i'.repeat(100),
    install_type: 'worker_install',
    status: 'failed',
    version: '   ',
    os_id: '',
    os_version: '12',
    arch: 'aarch64',
    step: 's'.repeat(200),
    exit_code: '127',
    error_message: 'e'.repeat(700)
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.install_id.length, 64);
    assert.equal(res.data.version, null);
    assert.equal(res.data.os_id, null);
    assert.equal(res.data.os_version, '12');
    assert.equal(res.data.step?.length, 128);
    assert.equal(res.data.exit_code, 127);
    assert.equal(res.data.error_message?.length, 512);
  }
});

test('parseShipyardMetricPayload rejects invalid fields', () => {
  assert.equal(parseShipyardMetricPayload(null).ok, false);
  assert.equal(
    parseShipyardMetricPayload({
      install_id: '',
      install_type: 'fresh_install',
      status: 'started'
    }).ok,
    false
  );
  assert.equal(
    parseShipyardMetricPayload({
      install_id: 'abc',
      install_type: 'upgrade',
      status: 'started'
    }).ok,
    false
  );
  assert.equal(
    parseShipyardMetricPayload({
      install_id: 'abc',
      install_type: 'reinstall',
      status: 'pending'
    }).ok,
    false
  );
  assert.equal(
    parseShipyardMetricPayload({
      install_id: 'abc',
      install_type: 'reinstall',
      status: 'failed',
      exit_code: 1.5
    }).ok,
    false
  );
  assert.equal(
    parseShipyardMetricPayload({
      install_id: 'abc',
      install_type: 'reinstall',
      status: 'failed',
      exit_code: 'oops'
    }).ok,
    false
  );
});
