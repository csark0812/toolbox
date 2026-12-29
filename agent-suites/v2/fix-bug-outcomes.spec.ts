import { defineClaimSuite, RECEIPT_JUDGE } from './claim-suite'

defineClaimSuite('fix-bug-outcomes', { judgePrompt: RECEIPT_JUDGE })
