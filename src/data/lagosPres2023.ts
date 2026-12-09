// ── 2023 Presidential Election — Lagos State full collation ───────────────
// Dataset built by scripts/irev-lagos: every polling-unit Form EC8A sheet on
// INEC IReV was rendered and read with AI vision, then rolled up
// PU → Ward → LGA → State. Unreadable / missing sheets carry a status and
// contribute nothing to the rollups (no guessed numbers).
import raw from './lagosPres2023.json';
import type { P23State } from './ekitiPres2023';

export const LAGOS_PRES_2023 = raw as P23State;
