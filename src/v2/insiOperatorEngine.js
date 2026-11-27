// INSI (insi.ai) Autonomous Executive Data Operator & Universal Connector Engine
// Isomorphic pure module (runs 100% client-side offline in browser & server-side in Express)

export const VALID_MASCOT_ANIMATIONS = Object.freeze([
  'slide_in',
  'idle_prompt',
  'thinking_pulse',
  'celebrate_sparkles',
  'nod_confirm',
  'alert_glow',
  'export_complete',
  'slide_out'
]);

export const VALID_AURA_COLORS = Object.freeze([
  '#00F0FF', // Cyan: Listening / Processing / General analysis
  '#00FF88', // Emerald: Positive growth / Target achieved / Export complete
  '#FFB800', // Amber: Warning / Margin dip / Missing schema fields
  '#FF3B5C', // Crimson: Critical anomaly / Sharp sales drop / Connection error
  '#A855F7'  // Purple: Forecasting / Strategic recommendation mode
]);

export const VALID_CONNECTOR_MODES = Object.freeze([
  'demo_sandbox',
  'file_upload',
  'api_webhook',
  'awaiting_data'
]);

// Phonetic variations of "Hey Inci" / "Hey, INSI" / "Hey I N S I" / "Hey In C I" / "Wake up Inci" / "Hey NCI" produced by browser Speech-to-Text engines
const WAKE_TOKEN_PATTERN =
  '(?:insi\\.ai|insi|inci|incy|insee|eensee|insy|insa|in-see|in\\s+see|in\\s+sea|in\\s+si|in\\s+c\\s+i|in\\s+c|i\\s+n\\s+s\\s+i|i\\.n\\.s\\.i\\.?|and\\s+see|and\\s+c|nci|n\\.c\\.i\\.|n\\s+c\\s+i|nsi|n\\s+s\\s+i|mci|m\\s+c\\s+i|nc|n\\.c\\.|n\\s+c|inc|i\\s+n\\s+c|ins|i\\s+n\\s+s|nse|n\\s+s\\s+e|nsc|n\\s+s\\s+c|ic|i\\s+c|ncc|nic|npc|nfc|nyc|unsee|hennessy|tennessee|aisi|emc|mvc|imc|ims|mc|m\\s+c|ec|e\\s+c|ac|a\\s+c|pc|vc|easy|izzy|issy|ancy|ansi|ency|enci|nancy|macy|messi|mercy|agency|fancy|infy|indy|envy|hainsi|hensy|heinsi|heynsi|ensi|moxi|moxy|moxie|insight\\s*bot|insight|inside|in\\s+sight|in\\s+side|i\\s+see|let\'?s\\s+see|dove|pigeon|bird|bot|robot|assistant)';

const WAKE_VERB_PATTERN = '(?:hey|hi|hello|ok|okay|yo|listen|wake\\s+up|wake|fly)';

const WAKE_WORD_REGEX = new RegExp(
  `^\\s*(?:${WAKE_VERB_PATTERN}[\\s,:.\\-!?]*)*(?:${WAKE_TOKEN_PATTERN})(?:[\\s,:.\\-!?]+(?:${WAKE_VERB_PATTERN}|${WAKE_TOKEN_PATTERN}|bro|buddy|man|please|now))*\\b[\\s,:.\\-!?]*`,
  'i'
);

const INLINE_WAKE_REGEX = new RegExp(
  `\\b(?:${WAKE_VERB_PATTERN})[\\s,:.\\-!?]+${WAKE_TOKEN_PATTERN}\\b[\\s,:.\\-!?]*`,
  'ig'
);

const DIRECT_VOICE_INTENT_REGEX =
  /\b(switch\s+to|hyderabad\s+metro|metro\s+dataset|metro\s+rail|metro\s+sound|metro\s+audio|station\s+announcement|shopping\s+mall|mall\s+dataset|retail\s+sales|show\s+revenue|show\s+sales|show\s+footfall|show\s+ridership|show\s+top|show\s+bottom|top\s+\d+|bottom\s+\d+|pie\s+chart|bar\s+chart|line\s+chart|open\s+table|data\s+table|close\s+table|hide\s+table|expand\s+table|collapse\s+table|export\s+pdf|export\s+excel|export\s+csv|export\s+summary|download\s+pdf|download\s+excel|download\s+csv|download\s+report|download\s+data|download\s+file|save\s+pdf|save\s+excel|save\s+csv|open\s+calendar|schedule\s+review|dark\s+mode|light\s+mode|toggle\s+theme|reset\s+filter|security\s+scan|executive\s+summary|generate\s+summary|ai\s+summary|overview|project\s+dossier|project\s+desire|stand\s+on|sit\s+on|scroll\s+down|scroll\s+up|sort\s+by|wake\s+up|are\s+you\s+listening|can\s+you\s+hear\s+me|can\s+you\s+do\s+something|dance|flex|roam|fly|flap\s+wings|perch|magic)\b/i;

const BARE_GREETING_REGEX =
  /^\s*(?:hey|hi|hello|hey\s+there|hi\s+there|hello\s+there|hey\s+in|hey\s+see|hey\s+c|hey\s+n|ok|okay|wake\s+up|wake\s+up\s+\w+|hey\s+\w+|are\s+you\s+there|are\s+you\s+listening|can\s+you\s+hear\s+me|can\s+you\s+do\s+something|test|testing|hello\s+\w+)\s*[.!?]*$/i;

const HEY_PREFIX_COMMAND_REGEX = /^\s*(?:hey|hi|hello|ok|okay|wake\s+up|listen)(?:\s+(?:bro|bot|robot|assistant|bird|dove|pigeon|moxi|insi|inci))?[\s,:.\-!?]+(.{3,})$/i;

/**
 * Normalizes raw browser SpeechRecognition transcripts so spaced letters and phonetic variants
 * like "Hey Inci", "Hey I N S I", "Hey In C I", "Wake up In C I", "Hey in-see", "Hey NCI", "Project Desire" normalize cleanly.
 */
export function normalizeSpeechTranscript(rawInput = '') {
  return String(rawInput || '')
    .replace(/\bI[\s.\-_]*N[\s.\-_]*S[\s.\-_]*I\b/gi, 'Inci')
    .replace(/\bIn[\s.\-_]*C[\s.\-_]*I\b/gi, 'Inci')
    .replace(/\bN[\s.\-_]*C[\s.\-_]*I\b/gi, 'NCI')
    .replace(/\bN[\s.\-_]*S[\s.\-_]*I\b/gi, 'NSI')
    .replace(/\b(?:in[\s\-_]*see|in[\s\-_]*sea|eensee|insee|incy|inci|insy|insi|moxi|moxy|moxie)\b/gi, 'Inci')
    .replace(/\bproject\s+(?:desire|design|doss|dosier|folder)\b/gi, 'Project Dossier')
    .replace(/^\s*hey[\s,]*inci\b[\s,]*(.+)$/i, 'Hey Inci, $1')
    .replace(/^\s*hey[\s,]*inci\s*$/i, 'Hey Inci')
    .replace(/^\s*wake\s+up[\s,]*inci\b[\s,]*(.+)$/i, 'Wake up Inci, $1')
    .replace(/^\s*wake\s+up[\s,]*inci\s*$/i, 'Wake up Inci')
    .replace(/\s+/g, ' ')
    .trim();
}

const FUZZY_SYNONYM_GROUPS = Object.freeze({
  revenue: [
    'monthly_revenue_inr',
    'revenue',
    'gross_sales',
    'sales',
    'total_sales',
    'net_sales',
    'turnover',
    'gmv',
    'amount',
    'total_revenue',
    'monthly_sales'
  ],
  store: [
    'store_name',
    'tenant_name',
    'tenant',
    'store',
    'outlet',
    'merchant',
    'brand',
    'station_name',
    'station',
    'unit_name',
    'name',
    'title'
  ],
  footfall: [
    'monthly_footfall',
    'footfall',
    'visitor_count',
    'visitors',
    'traffic',
    'daily_ridership',
    'ridership',
    'passengers',
    'customers',
    'walk_ins'
  ],
  category: [
    'category',
    'mall_zone',
    'zone',
    'sector',
    'department',
    'segment',
    'corridor',
    'line',
    'region',
    'city',
    'floor_level',
    'floor'
  ],
  conversion: [
    'conversion_rate_pct',
    'conversion_rate',
    'conversion',
    'checkout_conversion',
    'yield_pct',
    'occupancy_pct'
  ],
  area: [
    'area_sqft',
    'sqft',
    'floor_area',
    'leasable_area',
    'size_sqft'
  ],
  rent: [
    'rent_inr',
    'monthly_rent',
    'rent',
    'lease_cost'
  ],
  basket: [
    'avg_basket_inr',
    'average_basket',
    'aov',
    'avg_order_value',
    'ticket_size'
  ],
  rating: [
    'csat_score',
    'customer_rating',
    'rating',
    'nps',
    'score'
  ],
  period: [
    'report_month',
    'month',
    'date',
    'period',
    'quarter',
    'year',
    'timestamp'
  ]
});

/**
 * Detects whether a voice/text input starts with or contains "Hey, INSI" / "Hey I N S I" / "Hey Insee" / "Wake up Insee" / "Hey NCI"
 * (or phonetic STT transcriptions like "Hey NC", "Hey INC", "Hey INS", "Hey NSE", "Hey easy", "Hey insight")
 */
export function detectWakeWordAndCommand(rawInput = '') {
  const original = normalizeSpeechTranscript(rawInput);
  if (!original) {
    return {
      wakeWordDetected: false,
      matchedWakePhrase: null,
      cleanCommand: '',
      normalizedTranscript: ''
    };
  }

  const prefixMatch = original.match(WAKE_WORD_REGEX);
  if (prefixMatch) {
    const stripped = original
      .slice(prefixMatch[0].length)
      .replace(INLINE_WAKE_REGEX, ' ')
      .replace(/^\s*(?:wake\s+up|hey|hi|hello|bro|please)[\s,:.\-!?]*/i, '')
      .trim();
    return {
      wakeWordDetected: true,
      matchedWakePhrase: prefixMatch[0].trim().replace(/[,:.\-!?]+$/, ''),
      cleanCommand: stripped || 'Give me an executive overview of the active dataset',
      normalizedTranscript: `Hey Inci${stripped ? ', ' + stripped : ''}`
    };
  }

  // Also check inline wake word e.g. "please hey Inci show revenue" or "wake up Inci"
  const inlineMatch = original.match(INLINE_WAKE_REGEX);
  if (inlineMatch) {
    const stripped = original
      .replace(INLINE_WAKE_REGEX, ' ')
      .replace(/^\s*(?:wake\s+up|hey|hi|hello|bro|please)[\s,:.\-!?]*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      wakeWordDetected: true,
      matchedWakePhrase: inlineMatch[0].trim().replace(/[,:.\-!?]+$/, ''),
      cleanCommand: stripped || 'Give me an executive overview of the active dataset',
      normalizedTranscript: `Hey Inci${stripped ? ', ' + stripped : ''}`
    };
  }

  // If user said "Hey <command>" or "Wake up <command>" and STT dropped or mangled "Inci"
  const heyPrefixMatch = original.match(HEY_PREFIX_COMMAND_REGEX);
  if (heyPrefixMatch && DIRECT_VOICE_INTENT_REGEX.test(heyPrefixMatch[1])) {
    const stripped = heyPrefixMatch[1].trim();
    return {
      wakeWordDetected: true,
      matchedWakePhrase: 'Hey Inci',
      cleanCommand: stripped,
      normalizedTranscript: `Hey Inci, ${stripped}`
    };
  }

  // If browser STT clipped "Inci" and heard bare "Hey" / "Wake up" / "Wake up [word]" / "Are you listening"
  if (BARE_GREETING_REGEX.test(original)) {
    return {
      wakeWordDetected: true,
      matchedWakePhrase: original,
      cleanCommand: 'Give me an executive overview of the active dataset',
      normalizedTranscript: 'Hey Inci'
    };
  }

  // Direct dashboard voice command spoken clearly into the microphone
  if (DIRECT_VOICE_INTENT_REGEX.test(original)) {
    return {
      wakeWordDetected: true,
      matchedWakePhrase: 'Hey Inci (Direct Voice Intent)',
      cleanCommand: original,
      normalizedTranscript: `Hey Inci, ${original}`
    };
  }

  return {
    wakeWordDetected: false,
    matchedWakePhrase: null,
    cleanCommand: original,
    normalizedTranscript: original
  };
}

/**
 * Extracts flat record arrays from arbitrary JSON payloads (Mode B & Mode C nested structures)
 * e.g. { data: { stores: [...] } }, { records: [...] }, { results: [...] }, or [...]
 */
export function extractConnectorRecords(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) {
    return payload.filter((r) => r && typeof r === 'object' && !Array.isArray(r));
  }
  if (typeof payload !== 'object') return [];

  // Direct common keys
  const priorityKeys = ['records', 'rows', 'data', 'stores', 'tenants', 'stations', 'items', 'results', 'sales', 'payload'];
  for (const key of priorityKeys) {
    const candidate = payload[key];
    if (Array.isArray(candidate) && candidate.length > 0 && typeof candidate[0] === 'object') {
      return candidate.filter((r) => r && typeof r === 'object' && !Array.isArray(r));
    }
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      for (const nestedKey of priorityKeys) {
        if (Array.isArray(candidate[nestedKey]) && candidate[nestedKey].length > 0) {
          return candidate[nestedKey].filter((r) => r && typeof r === 'object' && !Array.isArray(r));
        }
      }
    }
  }

  // Fallback: search any object property or nested property that holds an array of objects
  for (const val of Object.values(payload)) {
    if (Array.isArray(val) && val.length > 0 && val[0] && typeof val[0] === 'object' && !Array.isArray(val[0])) {
      return val;
    }
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      for (const subVal of Object.values(val)) {
        if (Array.isArray(subVal) && subVal.length > 0 && subVal[0] && typeof subVal[0] === 'object' && !Array.isArray(subVal[0])) {
          return subVal;
        }
      }
    }
  }

  return [];
}

/**
 * Resolves schema columns & fuzzy business synonyms from arbitrary datasets
 */
export function resolveFuzzySchema(rows = [], explicitFields = []) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const fieldSet = new Set(
    (Array.isArray(explicitFields) && explicitFields.length
      ? explicitFields
      : safeRows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : []))
    ).filter((k) => k && !k.startsWith('_insightboard_'))
  );
  const fields = Array.from(fieldSet);

  const numericFields = fields.filter((key) => {
    const sample = safeRows
      .slice(0, 100)
      .map((r) => r?.[key])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
    if (!sample.length) return false;
    const numericCount = sample.filter((v) => {
      const cleaned = typeof v === 'string' ? v.replace(/[₹$,%\s,]/g, '') : v;
      return cleaned !== '' && Number.isFinite(Number(cleaned));
    }).length;
    return numericCount / sample.length >= 0.7;
  });

  const categoricalFields = fields.filter((k) => !numericFields.includes(k));

  const findFieldByConcept = (concept, pool = fields) => {
    const candidates = FUZZY_SYNONYM_GROUPS[concept] || [concept];
    const lowerMap = new Map(pool.map((f) => [f.toLowerCase(), f]));
    for (const c of candidates) {
      if (lowerMap.has(c.toLowerCase())) return lowerMap.get(c.toLowerCase());
    }
    for (const c of candidates) {
      const partial = pool.find((f) => f.toLowerCase().includes(c.toLowerCase()));
      if (partial) return partial;
    }
    return null;
  };

  const labelField =
    findFieldByConcept('store', categoricalFields) ||
    findFieldByConcept('category', categoricalFields) ||
    categoricalFields[0] ||
    fields[0] ||
    'record';

  const categoryField =
    findFieldByConcept('category', categoricalFields) ||
    categoricalFields.find((f) => f !== labelField) ||
    labelField;

  const primaryMetric =
    findFieldByConcept('revenue', numericFields) ||
    findFieldByConcept('footfall', numericFields) ||
    numericFields[0] ||
    null;

  const footfallMetric =
    findFieldByConcept('footfall', numericFields) ||
    numericFields.find((f) => f !== primaryMetric) ||
    primaryMetric;

  const periodField = findFieldByConcept('period', fields);

  return {
    detectedSchemaKeys: fields,
    numericFields,
    categoricalFields,
    labelField,
    categoryField,
    primaryMetric,
    footfallMetric,
    periodField,
    fuzzyMappings: {
      revenue: findFieldByConcept('revenue', numericFields),
      store: findFieldByConcept('store', fields),
      footfall: findFieldByConcept('footfall', numericFields),
      category: findFieldByConcept('category', fields),
      conversion: findFieldByConcept('conversion', numericFields),
      area: findFieldByConcept('area', numericFields),
      rent: findFieldByConcept('rent', numericFields),
      basket: findFieldByConcept('basket', numericFields),
      period: periodField
    }
  };
}

/**
 * Enforces the Spoken Brevity Rule: strictly <= 35 words
 */
export function enforceVoiceBrevity(text = '') {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) {
    return 'INSI ready. Your dashboard is synchronized with the active dataset.';
  }
  const words = cleaned.split(' ');
  if (words.length <= 35) return cleaned;
  const truncated = words.slice(0, 34).join(' ').replace(/[,;:\-]+$/, '');
  return truncated.endsWith('.') || truncated.endsWith('!') ? truncated : `${truncated}.`;
}

function toFiniteNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₹$,%\s,]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatCompactNumber(val) {
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1e7) return `${(num / 1e7).toFixed(2)} Cr`;
  if (Math.abs(num) >= 1e5) return `${(num / 1e5).toFixed(2)} L`;
  if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

/**
 * Resolves which metric field the user's natural language command is asking about
 */
function resolveRequestedMetric(commandLower, schema) {
  const { numericFields, fuzzyMappings, primaryMetric } = schema;
  if (!numericFields.length) return null;

  // Direct column name match
  for (const field of numericFields) {
    const human = field.toLowerCase().replace(/[_-]+/g, ' ');
    if (commandLower.includes(field.toLowerCase()) || commandLower.includes(human)) {
      return field;
    }
  }

  if (/\b(footfall|visitor|visitors|traffic|ridership|passenger|walk[- ]?in)\b/.test(commandLower) && fuzzyMappings.footfall) {
    return fuzzyMappings.footfall;
  }
  if (/\b(conversion|checkout|yield|occupancy)\b/.test(commandLower) && fuzzyMappings.conversion) {
    return fuzzyMappings.conversion;
  }
  if (/\b(rent|lease)\b/.test(commandLower) && fuzzyMappings.rent) {
    return fuzzyMappings.rent;
  }
  if (/\b(area|sqft|square|space)\b/.test(commandLower) && fuzzyMappings.area) {
    return fuzzyMappings.area;
  }
  if (/\b(basket|aov|ticket|order value)\b/.test(commandLower) && fuzzyMappings.basket) {
    return fuzzyMappings.basket;
  }
  if (/\b(revenue|sales|gross|turnover|gmv|income|money|top|bottom|best|worst|lowest|highest)\b/.test(commandLower) && fuzzyMappings.revenue) {
    return fuzzyMappings.revenue;
  }

  return primaryMetric || numericFields[0];
}

/**
 * Resolves which dimension/grouping column the user is asking for (e.g. "by store", "by zone", "by category")
 */
function resolveRequestedDimension(commandLower, schema) {
  const { detectedSchemaKeys, fuzzyMappings, labelField, categoryField } = schema;

  for (const field of detectedSchemaKeys) {
    const human = field.toLowerCase().replace(/[_-]+/g, ' ');
    if (commandLower.includes(`by ${field.toLowerCase()}`) || commandLower.includes(`by ${human}`)) {
      return field;
    }
  }

  if (/\bby\s+(?:store|stores|tenant|tenants|outlet|outlets|merchant|brand|station|stations)\b/.test(commandLower)) {
    return fuzzyMappings.store || labelField;
  }
  if (/\bby\s+(?:zone|zones|category|categories|sector|department|corridor|line|floor)\b/.test(commandLower)) {
    return fuzzyMappings.category || categoryField;
  }
  if (/\bby\s+(?:month|date|period|quarter|year|time)\b/.test(commandLower) && fuzzyMappings.period) {
    return fuzzyMappings.period;
  }
  if (/\b(store|stores|tenant|tenants|station|stations)\b/.test(commandLower) && fuzzyMappings.store) {
    return fuzzyMappings.store;
  }
  if (/\b(zone|zones|category|categories|line)\b/.test(commandLower) && fuzzyMappings.category) {
    return fuzzyMappings.category;
  }

  return labelField || categoryField || detectedSchemaKeys[0] || 'record';
}

/**
 * Maps INSI structured mascot_state into the visual `insi` robot pet controller state & prop
 */
export function mapMascotStateToRobotAction(mascotState = {}) {
  const anim = mascotState.animation || 'idle_prompt';
  switch (anim) {
    case 'celebrate_sparkles':
      return { state: 'celebrating', prop: 'magician_wand', size: 'lg', sound: 'celebrate' };
    case 'thinking_pulse':
      return { state: 'heavy_ai', prop: 'ai_power_core', size: 'xl', sound: 'appear' };
    case 'alert_glow':
      return { state: 'surprised', prop: 'chart_holo', size: 'lg', sound: 'error' };
    case 'export_complete':
      return { state: 'exporting', prop: 'chair_laptop', size: 'md', sound: 'celebrate' };
    case 'nod_confirm':
      return { state: 'viewing_charts', prop: 'chart_holo', size: 'md', sound: 'appear' };
    case 'slide_in':
      return { state: 'waving', prop: 'chair_laptop', size: 'md', sound: 'appear' };
    case 'slide_out':
      return { state: 'idle', prop: 'chair_laptop', size: 'sm', sound: 'disappear', visible: false };
    case 'idle_prompt':
    default:
      return { state: 'idle', prop: 'chair_laptop', size: 'md', sound: 'appear' };
  }
}

/**
 * Main Autonomous Operator Execution Function
 * Strictly outputs the Mandatory Structured JSON Output Schema grounded in the active dataset.
 */
export function executeInsiCommand({
  rows = [],
  fields = [],
  datasetName = 'Active Dataset',
  command = '',
  activeMode = 'demo_sandbox'
} = {}) {
  const safeRows = extractConnectorRecords(rows);
  const resolvedMode = VALID_CONNECTOR_MODES.includes(activeMode)
    ? activeMode
    : safeRows.length === 0
    ? 'awaiting_data'
    : 'demo_sandbox';

  const wakeInfo = detectWakeWordAndCommand(command);
  const effectiveCommand = wakeInfo.cleanCommand || 'Summarize the active dataset';
  const cmdLower = effectiveCommand.toLowerCase();

  // Case 0: No records loaded yet -> awaiting_data
  if (!safeRows.length) {
    return {
      mascot_state: {
        animation: 'idle_prompt',
        aura_color: '#FFB800',
        ui_panel_visibility: 'expanded'
      },
      connector_status: {
        active_mode: 'awaiting_data',
        detected_schema_keys: [],
        total_records_analyzed: 0
      },
      voice_reply: enforceVoiceBrevity(
        'I am listening! Please load the instant demo sandbox, drop a CSV or JSON file, or connect a live webhook so I can analyze your records.'
      ),
      executive_summary: {
        headline: 'Awaiting Dataset Connection in Universal Connector Hub',
        key_insights: [
          '0 records currently loaded in session context.',
          'Supports Mode A (Demo Sandbox), Mode B (POS/ERP CSV & JSON Dropzone), and Mode C (Live REST/Webhook Feed).'
        ],
        recommended_next_step: 'Select Mode A Demo Sandbox or drag and drop a CSV/JSON export to start instant analysis.'
      },
      dashboard_actions: [
        {
          action_type: 'reset_dashboard',
          chart_config: {
            chart_type: 'none',
            title: 'Awaiting Dataset',
            x_axis_key: 'none',
            y_axis_key: 'none',
            aggregation: 'none',
            sort_order: 'none'
          },
          filter_config: {
            target_field: null,
            operator: 'none',
            value: null,
            highlight_color: '#FFB800'
          },
          export_config: {
            trigger_download: false,
            file_format: 'none',
            suggested_filename: 'insight_board_export'
          }
        }
      ],
      processed_data: []
    };
  }

  const schema = resolveFuzzySchema(safeRows, fields);
  const metricKey = resolveRequestedMetric(cmdLower, schema);
  const dimensionKey = resolveRequestedDimension(cmdLower, schema);

  // Detect chart type preference from command
  let requestedChartType = 'bar';
  if (/\b(pie|donut|share|distribution)\b/.test(cmdLower)) requestedChartType = 'pie';
  else if (/\b(line|trend|timeline|over time)\b/.test(cmdLower)) requestedChartType = 'line';
  else if (/\b(area)\b/.test(cmdLower)) requestedChartType = 'area';
  else if (/\b(scatter|correlation)\b/.test(cmdLower)) requestedChartType = 'scatter';
  else if (/\b(kpi|card|scorecard)\b/.test(cmdLower)) requestedChartType = 'kpi_cards';

  // Detect aggregation preference
  let requestedAggregation = 'sum';
  if (/\b(average|avg|mean)\b/.test(cmdLower)) requestedAggregation = 'average';
  else if (/\b(count|number of)\b/.test(cmdLower)) requestedAggregation = 'count';
  else if (/\b(min|minimum|lowest)\b/.test(cmdLower)) requestedAggregation = 'min';
  else if (/\b(max|maximum|highest)\b/.test(cmdLower)) requestedAggregation = 'max';

  // Detect Top N / Bottom N / Anomaly Highlighting
  const bottomMatch = cmdLower.match(/\b(?:bottom|lowest|worst|underperforming)\s*(\d+)?\b/);
  const topMatch = cmdLower.match(/\b(?:top|highest|best|leading)\s*(\d+)?\b/);
  const wantsAnomalies = /\b(anomal|outlier|alert|drop|risk|red|underperform|bottom|lowest|worst)\b/.test(cmdLower);
  const wantsReset = /\b(reset|clear all|clear filter|show all|restore)\b/.test(cmdLower);
  const wantsCompare = /\b(compare|versus|vs\.?|period|variance)\b/.test(cmdLower);

  // Detect file export request (any natural phrasing: download pdf, export excel, save csv, get report, etc.)
  const wantsExport = /\b(export|download|save|extract|print\s+pdf|get\s+pdf|get\s+excel|get\s+csv|pdf\s+report|excel\s+sheet|csv\s+file)\b/.test(cmdLower);
  let exportFormat = 'none';
  if (wantsExport) {
    if (/\bjson\b/.test(cmdLower)) exportFormat = 'json';
    else if (/\b(txt|summary|brief|text)\b/.test(cmdLower)) exportFormat = 'executive_summary_txt';
    else exportFormat = 'csv';
  }

  // Aggregate dataset by dimensionKey and metricKey
  const groupMap = new Map();
  for (const row of safeRows) {
    const labelVal = String(row?.[dimensionKey] ?? row?.[schema.labelField] ?? 'Unknown').trim() || 'Unknown';
    const rawNum = metricKey ? toFiniteNumber(row?.[metricKey]) : 1;
    const secondaryNum =
      schema.footfallMetric && schema.footfallMetric !== metricKey
        ? toFiniteNumber(row?.[schema.footfallMetric])
        : 0;
    const current = groupMap.get(labelVal) || {
      [dimensionKey]: labelVal,
      count: 0,
      sum: 0,
      min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY,
      secondarySum: 0,
      category: String(row?.[schema.categoryField] ?? '')
    };
    current.count += 1;
    current.sum += rawNum;
    current.min = Math.min(current.min, rawNum);
    current.max = Math.max(current.max, rawNum);
    current.secondarySum += secondaryNum;
    groupMap.set(labelVal, current);
  }

  const totalMetricSum = Array.from(groupMap.values()).reduce((acc, item) => acc + item.sum, 0);
  const meanGroupValue = groupMap.size ? totalMetricSum / groupMap.size : 0;

  let aggregatedRows = Array.from(groupMap.values()).map((item) => {
    const computedValue =
      requestedAggregation === 'average'
        ? Number((item.sum / Math.max(1, item.count)).toFixed(2))
        : requestedAggregation === 'count'
        ? item.count
        : requestedAggregation === 'min'
        ? item.min
        : requestedAggregation === 'max'
        ? item.max
        : Number(item.sum.toFixed(2));
    const sharePct = totalMetricSum > 0 ? Number(((item.sum / totalMetricSum) * 100).toFixed(2)) : 0;
    const varianceFromMeanPct =
      meanGroupValue > 0 ? Number((((item.sum - meanGroupValue) / meanGroupValue) * 100).toFixed(1)) : 0;

    const record = {
      [dimensionKey]: item[dimensionKey],
      ...(metricKey ? { [metricKey]: computedValue } : { record_count: item.count }),
      records_merged: item.count,
      portfolio_share_pct: sharePct,
      variance_vs_mean_pct: varianceFromMeanPct
    };
    if (schema.footfallMetric && schema.footfallMetric !== metricKey) {
      record[schema.footfallMetric] = Number(item.secondarySum.toFixed(2));
    }
    return record;
  });

  const valueKey = metricKey || 'record_count';
  const sortOrder = bottomMatch && !topMatch ? 'asc' : 'desc';
  aggregatedRows.sort((a, b) =>
    sortOrder === 'asc'
      ? Number(a[valueKey] || 0) - Number(b[valueKey] || 0)
      : Number(b[valueKey] || 0) - Number(a[valueKey] || 0)
  );

  // Determine Top N / Bottom N highlight count
  const bottomCount = bottomMatch ? Math.max(1, Math.min(10, Number(bottomMatch[1] || 2))) : 0;
  const topCount = topMatch ? Math.max(1, Math.min(10, Number(topMatch[1] || 3))) : 0;

  // Annotate anomaly / highlight flags on processed_data
  const descendSorted = [...aggregatedRows].sort((a, b) => Number(b[valueKey] || 0) - Number(a[valueKey] || 0));
  const ascendSorted = [...aggregatedRows].sort((a, b) => Number(a[valueKey] || 0) - Number(b[valueKey] || 0));
  const bottomNames = new Set(ascendSorted.slice(0, bottomCount || 2).map((r) => r[dimensionKey]));
  const topNames = new Set(descendSorted.slice(0, topCount || 2).map((r) => r[dimensionKey]));

  const processedData = aggregatedRows.map((row) => {
    const isBottom = bottomNames.has(row[dimensionKey]);
    const isTop = topNames.has(row[dimensionKey]);
    let statusTag = 'normal';
    let highlightColor = null;

    if ((bottomMatch || wantsAnomalies) && isBottom) {
      statusTag = 'anomaly_low';
      highlightColor = '#FF3B5C';
    } else if (topMatch && isTop) {
      statusTag = 'leader_high';
      highlightColor = '#00FF88';
    }

    return {
      ...row,
      insi_status: statusTag,
      insi_highlight_color: highlightColor
    };
  });

  const leader = descendSorted[0];
  const laggard = ascendSorted[0];
  const secondLaggard = ascendSorted[1];

  // Build Multi-Step Dashboard Actions Array
  const dashboardActions = [];

  if (wantsReset) {
    dashboardActions.push({
      action_type: 'reset_dashboard',
      chart_config: {
        chart_type: 'bar',
        title: `Full Portfolio Overview (${datasetName})`,
        x_axis_key: dimensionKey,
        y_axis_key: valueKey,
        aggregation: 'sum',
        sort_order: 'desc'
      },
      filter_config: {
        target_field: null,
        operator: 'none',
        value: null,
        highlight_color: null
      },
      export_config: {
        trigger_download: false,
        file_format: 'none',
        suggested_filename: 'insight_board_reset'
      }
    });
  } else {
    // 1. Primary Chart Action
    dashboardActions.push({
      action_type: wantsCompare ? 'compare_periods' : 'render_chart',
      chart_config: {
        chart_type: requestedChartType,
        title: `${valueKey.replace(/_/g, ' ').toUpperCase()} by ${dimensionKey.replace(/_/g, ' ').toUpperCase()}`,
        x_axis_key: dimensionKey,
        y_axis_key: valueKey,
        aggregation: requestedAggregation,
        sort_order: sortOrder
      },
      filter_config: {
        target_field: dimensionKey,
        operator: bottomMatch ? 'bottom_n' : topMatch ? 'top_n' : 'none',
        value: bottomMatch ? String(bottomCount) : topMatch ? String(topCount) : null,
        highlight_color: bottomMatch || wantsAnomalies ? '#FF3B5C' : topMatch ? '#00FF88' : null
      },
      export_config: {
        trigger_download: false,
        file_format: 'none',
        suggested_filename: 'insight_board_chart'
      }
    });

    // 2. Highlight Anomalies or Filter Table Action if requested
    if (bottomMatch || wantsAnomalies) {
      const targetN = bottomCount || 2;
      const flaggedList = ascendSorted.slice(0, targetN).map((r) => r[dimensionKey]);
      dashboardActions.push({
        action_type: 'highlight_anomalies',
        chart_config: {
          chart_type: requestedChartType,
          title: `Bottom ${targetN} Underperforming ${dimensionKey.replace(/_/g, ' ')} Flagged in Red`,
          x_axis_key: dimensionKey,
          y_axis_key: valueKey,
          aggregation: requestedAggregation,
          sort_order: 'asc'
        },
        filter_config: {
          target_field: dimensionKey,
          operator: 'bottom_n',
          value: flaggedList.join(', '),
          highlight_color: '#FF3B5C'
        },
        export_config: {
          trigger_download: false,
          file_format: 'none',
          suggested_filename: 'insight_board_anomalies'
        }
      });
    } else if (topMatch) {
      const targetN = topCount || 3;
      const topList = descendSorted.slice(0, targetN).map((r) => r[dimensionKey]);
      dashboardActions.push({
        action_type: 'filter_table',
        chart_config: {
          chart_type: requestedChartType,
          title: `Top ${targetN} Leading ${dimensionKey.replace(/_/g, ' ')}`,
          x_axis_key: dimensionKey,
          y_axis_key: valueKey,
          aggregation: requestedAggregation,
          sort_order: 'desc'
        },
        filter_config: {
          target_field: dimensionKey,
          operator: 'top_n',
          value: topList.join(', '),
          highlight_color: '#00FF88'
        },
        export_config: {
          trigger_download: false,
          file_format: 'none',
          suggested_filename: 'insight_board_top_leaders'
        }
      });
    }

    // 3. Export File Action if requested
    if (wantsExport && exportFormat !== 'none') {
      const slug = String(datasetName || 'insight_board')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 36);
      dashboardActions.push({
        action_type: 'export_file',
        chart_config: {
          chart_type: 'none',
          title: 'Automated File Export',
          x_axis_key: dimensionKey,
          y_axis_key: valueKey,
          aggregation: requestedAggregation,
          sort_order: sortOrder
        },
        filter_config: {
          target_field: null,
          operator: 'none',
          value: null,
          highlight_color: '#00FF88'
        },
        export_config: {
          trigger_download: true,
          file_format: exportFormat,
          suggested_filename: `${slug}_${valueKey}_export`
        }
      });
    }
  }

  // Determine Mascot Animation & Aura Color
  let animation = 'nod_confirm';
  let auraColor = '#00F0FF';

  if (wantsExport) {
    animation = 'export_complete';
    auraColor = '#00FF88';
  } else if (bottomMatch || wantsAnomalies) {
    animation = 'alert_glow';
    auraColor = '#FF3B5C';
  } else if (topMatch) {
    animation = 'celebrate_sparkles';
    auraColor = '#00FF88';
  } else if (/\b(forecast|predict|recommend|strategy|what[- ]?if|simulate)\b/.test(cmdLower)) {
    animation = 'thinking_pulse';
    auraColor = '#A855F7';
  } else {
    animation = 'celebrate_sparkles';
    auraColor = '#00F0FF';
  }

  const leaderName = leader?.[dimensionKey] || 'Top unit';
  const leaderVal = formatCompactNumber(leader?.[valueKey] || 0);
  const secondLeader = descendSorted[1];
  const secondLeaderName = secondLeader?.[dimensionKey] || null;
  const secondLeaderVal = secondLeader ? formatCompactNumber(secondLeader?.[valueKey] || 0) : null;
  const thirdLeader = descendSorted[2];
  const thirdLeaderName = thirdLeader?.[dimensionKey] || null;
  const laggardName = laggard?.[dimensionKey] || 'Lowest unit';
  const laggardVal = formatCompactNumber(laggard?.[valueKey] || 0);
  const secondLaggardName = secondLaggard?.[dimensionKey] || null;
  const totalFormatted = formatCompactNumber(totalMetricSum);
  const meanFormatted = formatCompactNumber(meanGroupValue);
  const spokenMetricName = String(valueKey || 'value')
    .replace(/_inr\b|_pct\b|_usd\b/gi, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  const spokenDimName = String(dimensionKey || 'unit')
    .replace(/[_-]+/g, ' ')
    .trim();

  // Silent Background Tensor & Statistical Z-Score Intelligence (runs invisibly behind the website)
  const numericVector = aggregatedRows.map((r) => Number(r[valueKey]) || 0);
  const vecN = numericVector.length || 1;
  const vecMean = numericVector.reduce((a, b) => a + b, 0) / vecN;
  const vecStdDev = Math.sqrt(numericVector.reduce((acc, v) => acc + (v - vecMean) ** 2, 0) / vecN);
  const zOutliers = aggregatedRows.filter((r) => {
    const val = Number(r[valueKey]) || 0;
    return vecStdDev > 0 && Math.abs((val - vecMean) / vecStdDev) >= 1.5;
  });

  // Detect if user only said bare wake-word ("Hey INSI", "Wake up NCI", "Can you hear me") with no specific task
  const isBareWakeGreeting =
    /^(?:give me an executive overview of the active dataset|hello|hi|hey|wake up|wake up.*|are you there|are you listening|can you hear me|can you do something|do something|talk to me|what can you do|test|testing)\s*[.!?]*$/i.test(
      effectiveCommand.trim()
    ) && !/\b(chart|top|bottom|export|revenue|footfall|conversion|zone|category|store|table|filter|reset|metro|calendar)\b/i.test(String(command || '').replace(WAKE_WORD_REGEX, ''));

  // Extract Full-App Automation Plan so voice or Run Command automates the entire website shell
  const automationPlan = {
    switchPreset: /\b(hyderabad|metro|rail|train|station)\b/.test(cmdLower) && /\b(switch|load|open|show|change|dataset|metro|go\s+to)\b/.test(cmdLower)
      ? 'metro'
      : /\b(shopping\s+mall|mall\s+dataset|retail\s+sales|retail\s+dataset|shopping)\b/.test(cmdLower) && /\b(switch|load|open|show|change|dataset|mall|go\s+to)\b/.test(cmdLower)
      ? 'mall'
      : null,
    playMetroAudio: /\b(metro\s+sound|metro\s+audio|play\s+metro|station\s+announcement|metro\s+announcement|replay\s+announcement)\b/.test(cmdLower),
    switchTab: isBareWakeGreeting
      ? null
      : /\b(overview\s+tab|6 charts|six charts|main charts|go\s+to\s+overview|show\s+charts)\b/.test(cmdLower)
      ? 'overview'
      : /\b(universal\s+connector|connector\s+tab|connector\s+hub|upload\s+tab|dropzone)\b/.test(cmdLower)
      ? 'connector'
      : /\b(command hub|decision|statistical hub|what[- ]?if|simulation|intelligence\s+tab)\b/.test(cmdLower)
      ? 'intelligence'
      : /\b(gnani|voice studio|sign in|login|gemini|ai\s+studio|puter|pollinations|generate\s+summary|ai\s+summary)\b/.test(cmdLower)
      ? 'studio'
      : /\b(compare dataset|comparison|diff|compare\s+tab)\b/.test(cmdLower)
      ? 'compare'
      : /\b(quota|usage|billing|limit)\b/.test(cmdLower)
      ? 'quotas'
      : /\b(expand all|show all modules)\b/.test(cmdLower)
      ? 'all'
      : null,
    exportAppFormat: /\b(pdf)\b/.test(cmdLower) && (wantsExport || /\b(report|file|document|chart)\b/.test(cmdLower))
      ? 'pdf'
      : /\b(excel|xlsx|spreadsheet|workbook)\b/.test(cmdLower) && (wantsExport || /\b(report|file|sheet)\b/.test(cmdLower))
      ? 'excel'
      : /\b(csv)\b/.test(cmdLower) && (wantsExport || /\b(report|file|data)\b/.test(cmdLower))
      ? 'csv'
      : /\b(download|export|save)\s+(?:the\s+)?(?:report|pdf|visual|chart|charts|dashboard)\b/.test(cmdLower)
      ? 'pdf'
      : /\b(download|export)\s+(?:the\s+)?(?:data|dataset|file|records)\b/.test(cmdLower)
      ? 'csv'
      : /^\s*(?:please\s+)?(?:download|export|download\s+it|export\s+it)\s*$/i.test(effectiveCommand.trim())
      ? 'pdf'
      : exportFormat !== 'none'
      ? exportFormat
      : null,
    toggleTheme: /\b(dark mode|dark theme|night mode)\b/.test(cmdLower)
      ? 'dark'
      : /\b(light mode|light theme|day mode)\b/.test(cmdLower)
      ? 'light'
      : /\b(toggle\s+theme|change\s+theme|switch\s+theme)\b/.test(cmdLower)
      ? 'toggle'
      : null,
    openCalendar: /\b(calendar|schedule|reminder|meeting|invite|ics)\b/.test(cmdLower),
    openTable: /\b(open table|show table|expand table|data table|records table|open data table)\b/.test(cmdLower)
      ? true
      : /\b(hide table|close table|collapse table)\b/.test(cmdLower)
      ? false
      : null,
    scrollDirection: /\b(scroll\s+down|page\s+down|move\s+down)\b/.test(cmdLower)
      ? 'down'
      : /\b(scroll\s+up|page\s+up|move\s+up)\b/.test(cmdLower)
      ? 'up'
      : /\b(scroll\s+to\s+top|go\s+to\s+top|top\s+of\s+page)\b/.test(cmdLower)
      ? 'top'
      : /\b(scroll\s+to\s+bottom|go\s+to\s+bottom|bottom\s+of\s+page)\b/.test(cmdLower)
      ? 'bottom'
      : null,
    triggerAiSummary: /\b(generate\s+summary|ai\s+summary|summarize\s+dataset|generate\s+executive\s+summary|run\s+ai\s+summary)\b/.test(cmdLower),
    perchOnDossier: /\b(project\s+dossier|project\s+desire|dossier|stand\s+on\s+project|sit\s+on\s+project|perch\s+on\s+project)\b/.test(cmdLower),
    resetFilters: wantsReset,
    searchQuery: (() => {
      const m = effectiveCommand.match(/\b(?:search\s+for|search|find|filter\s+by|lookup)\s+["']?([a-z0-9\s&.-]{2,32})["']?$/i);
      if (!m) return null;
      const candidate = m[1].trim();
      if (/^(store|stores|zone|zones|category|categories|revenue|footfall|red|top|bottom|chart|bar|pie|line|csv|json|pdf|excel)$/i.test(candidate)) {
        return null;
      }
      return candidate;
    })(),
    sortField: /\b(sort\s+by|sort\s+descending|sort\s+ascending|sort\s+high|sort\s+low)\b/.test(cmdLower) ? valueKey : null,
    sortDir: /\b(sort\s+ascending|sort\s+low\s+to\s+high|lowest\s+first)\b/.test(cmdLower) ? 'asc' : 'desc'
  };

  // Distinct, Context-Specific Spoken Voice Reply (Strictly <= 35 words, never repeats identical wording back-to-back)
  let rawVoiceReply = '';
  if (isBareWakeGreeting) {
    const greetings = [
      `I am wide awake and listening with ${safeRows.length} records in ${datasetName}. Ask me to switch to Hyderabad Metro, show top stores, open the table, or export a PDF report.`,
      `Hey! INSI is online on your board. ${leaderName} currently leads ${spokenMetricName} at ${leaderVal}. Tell me what chart, filter, or report export to automate next.`,
      `Listening live across ${safeRows.length} records. Say switch to Hyderabad Metro, show top 3 leaders, open data table, or export Excel to automate your workflow.`
    ];
    const idx = Math.abs(Date.now() + safeRows.length) % greetings.length;
    rawVoiceReply = greetings[idx];
  } else if (automationPlan.switchPreset === 'metro') {
    rawVoiceReply = `Switching your workspace to the Hyderabad Metro Rail dataset now and updating all charts and station KPIs.`;
  } else if (automationPlan.switchPreset === 'mall') {
    rawVoiceReply = `Switching your workspace to the Shopping Mall and Retail Sales portfolio across ${safeRows.length} stores.`;
  } else if (automationPlan.toggleTheme) {
    rawVoiceReply = `Switched your dashboard to ${automationPlan.toggleTheme} mode.`;
  } else if (automationPlan.openCalendar) {
    rawVoiceReply = `Opened your executive calendar invite for ${datasetName} with KPI totals and top segment pre-filled.`;
  } else if (automationPlan.switchTab) {
    rawVoiceReply = `Navigated to the requested workspace module and synchronized all ${safeRows.length} active records.`;
  } else if (automationPlan.openTable === true) {
    rawVoiceReply = `Expanded the Dataset Records Explorer table showing all ${safeRows.length} active records.`;
  } else if (automationPlan.searchQuery) {
    rawVoiceReply = `Filtered the entire dashboard for "${automationPlan.searchQuery}". All charts and KPIs now reflect matching records.`;
  } else if (wantsReset) {
    rawVoiceReply = `All filters and searches are cleared! Restored all ${safeRows.length} records in ${datasetName} across ${schema.detectedSchemaKeys.length} columns.`;
  } else if (automationPlan.exportAppFormat === 'pdf') {
    rawVoiceReply = `Automated your full PDF visual report export across all charts and ${safeRows.length} records in ${datasetName}.`;
  } else if (automationPlan.exportAppFormat === 'excel') {
    rawVoiceReply = `Exporting your formatted Excel workbook now with ${safeRows.length} records and ${leaderName} leading at ${leaderVal}.`;
  } else if ((bottomMatch || wantsAnomalies) && wantsExport) {
    rawVoiceReply = `Chart rendered! ${leaderName} leads at ${leaderVal}, while ${laggardName}${secondLaggardName ? ` and ${secondLaggardName}` : ''} are highlighted in crimson. Your ${exportFormat.toUpperCase()} export is downloading now.`;
  } else if (bottomMatch || wantsAnomalies) {
    rawVoiceReply = `Flagged in crimson! ${laggardName} (${laggardVal})${secondLaggardName ? ` and ${secondLaggardName}` : ''} are the lowest on ${spokenMetricName}, trailing the ${meanFormatted} portfolio average.`;
  } else if (topMatch) {
    rawVoiceReply = `Top ${topCount || 3} leaders highlighted in emerald! ${leaderName} ranks first in ${spokenMetricName} at ${leaderVal}${secondLeaderName ? `, followed by ${secondLeaderName} at ${secondLeaderVal}` : ''}${thirdLeaderName ? ` and ${thirdLeaderName}` : ''}.`;
  } else if (wantsExport) {
    rawVoiceReply = `Exporting your ${exportFormat.replace(/_/g, ' ').toUpperCase()} file now! Total ${spokenMetricName} across ${safeRows.length} records is ${totalFormatted}, led by ${leaderName} at ${leaderVal}.`;
  } else if (requestedChartType === 'pie') {
    rawVoiceReply = `Switched to a ${spokenMetricName} share pie chart by ${spokenDimName}! ${leaderName} holds the largest share at ${leader?.portfolio_share_pct || 0}% (${leaderVal}).`;
  } else if (requestedChartType === 'line' || requestedChartType === 'area') {
    rawVoiceReply = `Rendered the ${requestedChartType} trend chart for ${spokenMetricName} across ${groupMap.size} ${spokenDimName} groups, averaging ${meanFormatted} per unit.`;
  } else if (requestedAggregation === 'average') {
    rawVoiceReply = `Calculated average ${spokenMetricName} by ${spokenDimName}: portfolio mean is ${meanFormatted}, led by ${leaderName} at ${leaderVal}.`;
  } else {
    rawVoiceReply = `Updated ${requestedChartType} chart of ${spokenMetricName} by ${spokenDimName}: total is ${totalFormatted} across ${groupMap.size} groups, led by ${leaderName} (${leaderVal}).`;
  }

  const voiceReply = enforceVoiceBrevity(rawVoiceReply);

  const keyInsights = [
    `Portfolio total for ${valueKey} across ${safeRows.length} records (${groupMap.size} distinct ${dimensionKey} groups) is ${Number(totalMetricSum.toFixed(2)).toLocaleString()} (mean: ${Number(meanGroupValue.toFixed(2)).toLocaleString()}, σ: ${Math.round(vecStdDev).toLocaleString()}).`,
    `Top Performer: ${leaderName} generated ${Number(leader?.[valueKey] || 0).toLocaleString()} (${leader?.portfolio_share_pct || 0}% of total portfolio, ${leader?.variance_vs_mean_pct >= 0 ? '+' : ''}${leader?.variance_vs_mean_pct || 0}% vs group mean).`,
    `Bottom Performer / Anomaly Check: ${laggardName} recorded ${Number(laggard?.[valueKey] || 0).toLocaleString()} (${laggard?.portfolio_share_pct || 0}% share, ${laggard?.variance_vs_mean_pct || 0}% vs group mean)${secondLaggardName ? `, followed by ${secondLaggardName} at ${Number(secondLaggard?.[valueKey] || 0).toLocaleString()}` : ''}${zOutliers.length ? ` · ${zOutliers.length} statistical outlier(s) isolated.` : '.'}`
  ];

  const headlineText = topMatch
    ? `Top ${topCount || 3} Leaders in ${spokenMetricName}: ${leaderName} (${leaderVal})${secondLeaderName ? ` & ${secondLeaderName} (${secondLeaderVal})` : ''}`
    : bottomMatch || wantsAnomalies
    ? `Underperforming Alert: ${laggardName} (${laggardVal})${secondLaggardName ? ` & ${secondLaggardName}` : ''} Flagged in Crimson`
    : requestedChartType === 'pie'
    ? `Distribution Share: ${leaderName} Captures ${leader?.portfolio_share_pct || 0}% of ${spokenMetricName}`
    : `${leaderName} leads ${valueKey.replace(/_/g, ' ')} (${leaderVal}) across ${safeRows.length} analyzed records in ${datasetName}`;

  return {
    mascot_state: {
      animation,
      aura_color: auraColor,
      ui_panel_visibility: 'expanded'
    },
    connector_status: {
      active_mode: resolvedMode,
      detected_schema_keys: schema.detectedSchemaKeys,
      total_records_analyzed: safeRows.length
    },
    voice_reply: voiceReply,
    executive_summary: {
      headline: headlineText,
      key_insights: keyInsights,
      recommended_next_step:
        bottomMatch || wantsAnomalies
          ? `Audit footfall-to-checkout conversion and lease cost for ${laggardName}${secondLaggardName ? ` and ${secondLaggardName}` : ''}, or run a +10% promotional traffic simulation.`
          : topMatch
          ? `Replicate promotional mix and merchandising from ${leaderName} across mid-tier units to lift overall portfolio yield.`
          : `Say "Hey INSI, highlight the bottom 2 ${dimensionKey.replace(/_/g, ' ')} in red and export a CSV" to isolate underperforming units.`
    },
    dashboard_actions: dashboardActions,
    processed_data: processedData,
    automation_plan: automationPlan
  };
}

/**
 * Generates an OpenAPI 3.1.0 specification so external corporate systems,
 * ChatGPT Custom GPT Actions, Claude MCP bridges, or Gemini Extensions can connect
 * directly to InsightBoard VDB without opening the browser UI.
 */
export function buildExternalConnectorOpenApiSpec(baseUrl = '') {
  const defaultOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://insightboard-dual-dataset.vercel.app';
  const cleanOrigin = String(baseUrl || defaultOrigin).replace(/\/$/, '');
  return {
    openapi: '3.1.0',
    info: {
      title: 'InsightBoard VDB — INSI Universal AI & Enterprise Data Connector',
      version: '3.0.0',
      description:
        'Stateless REST & Webhook Connector for InsightBoard VDB (insi.ai). Allows external POS/ERP systems, ChatGPT Custom GPT Actions, Claude, Gemini, or corporate webhooks to push datasets and natural-language commands and receive deterministic INSI Structured JSON analytics without opening the web dashboard.'
    },
    servers: [{ url: cleanOrigin, description: 'InsightBoard VDB Connector Endpoint' }],
    paths: {
      '/api/connector/analyze': {
        post: {
          operationId: 'executeInsiAnalysis',
          summary: 'Run INSI Executive Data Operator on raw JSON records or preset datasets',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    command: {
                      type: 'string',
                      description: 'Natural language command (e.g. "Hey INSI, show revenue by store as a bar chart, highlight the bottom 2 stores in red, and export a CSV")'
                    },
                    active_mode: {
                      type: 'string',
                      enum: ['demo_sandbox', 'file_upload', 'api_webhook', 'awaiting_data'],
                      default: 'api_webhook'
                    },
                    dataset_name: {
                      type: 'string',
                      description: 'Human-readable name of the dataset or POS source'
                    },
                    records: {
                      type: 'array',
                      description: 'Array of JSON records (or nested payload object). If omitted in demo_sandbox mode, uses the built-in Shopping Mall & Retail dataset.',
                      items: { type: 'object' }
                    }
                  },
                  required: ['command']
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Deterministic INSI Structured Output Schema',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: [
                      'mascot_state',
                      'connector_status',
                      'voice_reply',
                      'executive_summary',
                      'dashboard_actions',
                      'processed_data'
                    ]
                  }
                }
              }
            }
          }
        }
      }
    }
  };
}
