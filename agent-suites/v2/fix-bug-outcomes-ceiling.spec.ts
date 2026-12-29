import { defineClaimSuite, RECEIPT_JUDGE } from './claim-suite'

defineClaimSuite('fix-bug-outcomes-ceiling', { judgePrompt: RECEIPT_JUDGE })
