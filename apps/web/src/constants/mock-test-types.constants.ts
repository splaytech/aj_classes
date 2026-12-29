// What depends on the type of a mock test with components (its stream): whether it stays open with
// no closing date, and the fee for people outside AJ Classes. A type not listed here closes on a
// date and costs the standard fee.
//
// openEnded is a copy of private.mock_test_options.open_ended, which is what the database obeys.
// Change both together, the database in a new migration: mock-test-options.parity.test.ts checks.

import { PROGRAMME_SLUGS } from './programmes.constants';

type MockTestTypeRule = { openEnded: boolean; fee: string };

const STANDARD_RULE: MockTestTypeRule = { openEnded: false, fee: '$5' };

export const MOCK_TEST_TYPE_RULES: Readonly<Record<string, MockTestTypeRule>> = {
  [PROGRAMME_SLUGS.naplan]: { openEnded: true, fee: '$2' },
};

export function mockTestTypeRule(stream: string | null): MockTestTypeRule {
  return (stream && MOCK_TEST_TYPE_RULES[stream]) || STANDARD_RULE;
}
