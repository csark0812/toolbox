import { defineClaimSuite, RECEIPT_JUDGE } from './claim-suite'

defineClaimSuite('fix-bug-prompt', { judgePrompt: RECEIPT_JUDGE })
