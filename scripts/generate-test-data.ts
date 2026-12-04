/**
 * Writes migrations/V1__test_data.sql: a realistic Mercy Regional EMS fleet for trying the portal.
 *
 *     bun run test-data            # dates relative to today
 *     bun run test-data 2026-12-03 # dates relative to a given day
 *
 * The data is generated from a fixed seed, so the same day always gives the same rows. Each
 * migration runs once per project: to load fresh data later, write it to a new version
 * (V2__…, V3__…) with --out, after a DELETE of the rows it replaces.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const args = process.argv.slice(2)
const outIndex = args.indexOf('--out')
const out = outIndex >= 0 ? args[outIndex + 1]! : join(import.meta.dir, '..', 'migrations', 'V1__test_data.sql')
const dayArg = args.find((a, i) => /^\d{4}-\d{2}-\d{2}$/.test(a) && args[i - 1] !== '--out')
const TODAY = dayArg ? new Date(dayArg + 'T17:00:00Z') : (() => { const d = new Date(); d.setUTCHours(17, 0, 0, 0); return d })()

// ---------- helpers ----------

/** Deterministic random numbers, so the same day always generates the same fleet. */
function rng(seed: number) {
    let t = seed
    return () => {
        t += 0x6d2b79f5
        let r = Math.imul(t ^ (t >>> 15), 1 | t)
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296
    }
}
const r = rng(20260610)
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000)
const iso = (d: Date) => d.toISOString()

/**
 * The migration grammar documents no escape for a quote inside a string, so the data never
 * contains one: apostrophes are written as the typographic ’.
 */
function lit(v: unknown): string {
    // An empty string is written as null, which stores no field: the entity's default applies
    if (v === null || v === undefined || v === '') return 'null'
    if (typeof v === 'boolean') return v ? 'true' : 'false'
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2)
    if (v instanceof Date) return `'${iso(v)}'`
    if (Array.isArray(v)) return `[${v.map(lit).join(', ')}]`
    return `'${String(v).replace(/'/g, '’')}'`
}

const sql: string[] = []
function insert(entity: string, row: Record<string, unknown>) {
    const cols = Object.keys(row)
    sql.push(`INSERT INTO ${entity} (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map(c => lit(row[c])).join(', ')});`)
}
const section = (title: string) => sql.push('', `-- ${title}`)

// ---------- reference data ----------

const STATIONS = [
    { id: 'owasso', name: 'Owasso', units: 18, roundTripMiles: 90, color: '#e8821e', hub: true, cadence: '2× / month — Sat 8:00 PM → Sun 2:00 PM', address: '9106 N Garnett Rd, Owasso, OK 74070' },
    { id: 'stfrancis', name: 'St. Francis (Tulsa)', units: 8, roundTripMiles: 68, color: '#178f8a', hub: false, cadence: 'Monthly — weeknight, 5:00–11:30 PM', address: '6161 S Yale Ave, Tulsa, OK' },
    { id: 'glenpool', name: 'Glenpool', units: 6, roundTripMiles: 90, color: '#2f6fb0', hub: false, cadence: 'Monthly — weeknight, 5:00–10:30 PM', address: 'Glenpool, OK' },
    { id: 'sandsprings', name: 'Sand Springs', units: 5, roundTripMiles: 60, color: '#3f8f4e', hub: false, cadence: 'Monthly — paired with Cleveland, 3:30–10:00 PM', address: 'Sand Springs, OK' },
    { id: 'vinita', name: 'Vinita', units: 5, roundTripMiles: 170, color: '#7a52b3', hub: false, cadence: 'Monthly — daytime long haul, 8 AM–4 PM', address: 'Vinita, OK' },
    { id: 'cleveland', name: 'Cleveland', units: 4, roundTripMiles: 0, color: '#5a6472', hub: false, cadence: 'Monthly — paired with Sand Springs (base town)', address: 'Cleveland, OK 74020' },
    { id: 'cleora', name: 'Cleora', units: 4, roundTripMiles: 195, color: '#a8552e', hub: false, cadence: 'Monthly — daytime long haul (Grand Lake)', address: 'Cleora, OK' },
]
const stationName = (id: string) => STATIONS.find(s => s.id === id)!.name

const PARTS = [
    { id: 'transit35', label: '3.5L EcoBoost (Transit)', oilFilter: 'FL-500S', airFilter: 'CK4Z-9601-A', cabinFilter: 'BK2Z-19N619-A', oilQuarts: 6.0, serviceRate: 101 },
    { id: 'transit37', label: '3.7L V6 (Transit)', oilFilter: 'FL-500S', airFilter: 'CK4Z-9601-A', cabinFilter: 'BK2Z-19N619-A', oilQuarts: 6.0, serviceRate: 101 },
    { id: 'e73', label: '7.3L V8 (E-Series / Super Duty)', oilFilter: 'FL-820S', airFilter: 'LCZ-2Z-9601-B', cabinFilter: '', oilQuarts: 7.0, serviceRate: 113 },
    { id: 'e68', label: '6.8L V10 (E-Series)', oilFilter: 'FL-820S', airFilter: 'F5OZ-9601-BB', cabinFilter: '', oilQuarts: 6.0, serviceRate: 107 },
    { id: 'support', label: 'Light-duty support', oilFilter: 'FL-500S', airFilter: 'FA-1927', cabinFilter: 'FP-70', oilQuarts: 6.0, serviceRate: 101 },
]

const SERVICES = [
    'Engine oil & oil filter change',
    'Engine air filter (every 3 months)',
    'Cabin air filter (every 6 months — Transit)',
    'Check & adjust all engine / mechanical fluids',
    'Check & inflate tires to sidewall pressure',
    'Lubricate all door latches & hinges',
    'Inspect headlights, turn signals, hazards',
    'Check & fill windshield washer fluid',
]

const BULLETINS = [
    { id: 'TSB 23-2245', appliesTo: ['Ford Transit 250'], title: '3.5L EcoBoost — cam phaser rattle on cold start', action: 'Updated phaser kit + PCM reflash if noise confirmed', issued: '2023-11' },
    { id: 'SSM 51877', appliesTo: ['Ford Transit 250', 'Ford Transit Connect'], title: 'Sliding door latch intermittent ajar warning', action: 'Clean/relube striker; replace latch if persists', issued: '2024-06' },
    { id: 'TSB 24-2103', appliesTo: ['Ford E-450', 'Ford E-350 Box', 'Ford F-250'], title: '7.3L V8 — oil pressure sensor weep at connector', action: 'Replace sensor with revised part; inspect harness', issued: '2024-03' },
    { id: 'TSB 21-2456', appliesTo: ['Ford E-450'], title: '6.8L V10 — exhaust manifold stud corrosion (salt regions)', action: 'Inspect at each service; torque check', issued: '2021-09' },
    { id: 'SSM 50990', appliesTo: ['Ford Explorer', 'Ford Expedition SSV'], title: 'Police/SSV idle-hours oil life — use severe schedule', action: 'Service on engine-hours, not miles alone', issued: '2023-02' },
    { id: 'TSB 25-2010', appliesTo: ['Ford F-150'], title: '5.0L V8 — oil consumption monitor procedure', action: 'Document consumption over 2 cycles before repair', issued: '2025-01' },
    { id: 'TSB 25-2188', appliesTo: ['Ford Transit 250'], title: 'Rear HVAC blend door actuator clicking (ambulance module)', action: 'Recalibrate actuator; replace if clicking returns', issued: '2025-08' },
]

type Day = { kind: string, label?: string, stationId?: string, title?: string, timeWindow?: string, detail?: string }
const SCHEDULE: Day[] = [
    { kind: 'shop', label: 'Shop', title: 'Admin & Restock', detail: 'Stock oil/filters, print decals, prep routes.' },
    { kind: 'run', stationId: 'stfrancis', label: 'St. Francis', title: 'Tulsa — St. Francis', timeWindow: '5:00 PM – 11:30 PM', detail: '8 units · 68 mi RT · evening low-demand' },
    { kind: 'shop', label: 'Shop', title: 'Bob’s Auto', detail: 'Regular shop day.' },
    { kind: 'run', stationId: 'sandsprings', label: 'Sand Spr.', title: 'Sand Springs + Cleveland', timeWindow: '3:30 PM – 10:00 PM', detail: '5 + 4 units · 60 mi RT · paired near-base run' },
    { kind: 'flex', label: 'Flex', title: 'Docs / Make-up', detail: 'Catch any unit unavailable Tue–Thu.' },
    { kind: 'run', stationId: 'owasso', label: 'Owasso #1', title: 'Owasso — Batch A', timeWindow: '8:00 PM → overnight', detail: '~9 of 18 · 90 mi RT · hub staging' },
    { kind: 'run', stationId: 'owasso', label: 'Owasso #1', title: 'Owasso — Finish', timeWindow: 'Sun 7:00 AM – 2:00 PM', detail: '~9 of 18 · complete hub batch' },
    { kind: 'shop', label: 'Shop', title: 'Admin / Bob’s Auto', detail: 'Invoice Owasso batch, restock.' },
    { kind: 'shop', label: 'Shop', title: 'Bob’s Auto', detail: 'Regular shop day.' },
    { kind: 'run', stationId: 'glenpool', label: 'Glenpool', title: 'Glenpool', timeWindow: '5:00 PM – 10:30 PM', detail: '6 units · 90 mi RT · evening' },
    { kind: 'run', stationId: 'vinita', label: 'Vinita', title: 'Vinita — Long Haul', timeWindow: '8:00 AM – 4:00 PM', detail: '5 units · 170 mi RT · daytime trip NE' },
    { kind: 'flex', label: 'Flex', title: 'Docs / Make-up', detail: 'Paperwork; shop work if clear.' },
    { kind: 'off' }, { kind: 'off' },
    { kind: 'shop', label: 'Shop', title: 'Admin / Bob’s Auto', detail: 'Route prep, restock.' },
    { kind: 'run', stationId: 'cleora', label: 'Cleora', title: 'Cleora — Long Haul', timeWindow: '8:00 AM – 4:00 PM', detail: '4 units · 195 mi RT · daytime (Grand Lake)' },
    { kind: 'shop', label: 'Shop', title: 'Bob’s Auto', detail: 'Regular shop day.' },
    { kind: 'flex', label: 'Quarterly', title: 'Air-Filter Sweep / Make-ups', timeWindow: '4:00 PM – 9:00 PM', detail: 'Engine air filters due (every 3 mo) + re-service missed units.' },
    { kind: 'flex', label: 'Flex', title: 'Docs', detail: 'Prep for Owasso #2.' },
    { kind: 'run', stationId: 'owasso', label: 'Owasso #2', title: 'Owasso — Batch A', timeWindow: '8:00 PM → overnight', detail: '~9 of 18 · 90 mi RT' },
    { kind: 'run', stationId: 'owasso', label: 'Owasso #2', title: 'Owasso — Finish', timeWindow: 'Sun 7:00 AM – 2:00 PM', detail: '~9 of 18 · complete batch' },
    { kind: 'flex', label: 'Make-up', title: 'Unavailable Units', timeWindow: 'flexible', detail: 'Service ambulances that were out on their scheduled date.' },
    { kind: 'flex', label: 'Make-up', title: 'Overflow / Shop', detail: 'Finish stragglers; shop work if clear.' },
    { kind: 'shop', label: 'Cycle Close', title: 'Invoicing + DEQ Run', detail: 'Submit invoices; haul used oil/filters to recycler.' },
    { kind: 'shop', label: 'Shop', title: 'Bob’s Auto', detail: 'Regular shop day.' },
    { kind: 'shop', label: 'Shop', title: 'Next-Cycle Prep', detail: 'Restock; confirm availability w/ Mercy.' },
    { kind: 'off' }, { kind: 'off' },
]

const STAFF = [
    { name: 'Jimmy Gramblin', email: 'jimmy@bobsauto.us', role: 'Admin', org: 'Bob’s Auto', active: true },
    { name: 'Dale Carter', email: 'dale@bobsauto.us', role: 'Technician', org: 'Bob’s Auto', active: true },
    { name: 'Miguel Reyes', email: 'miguel@bobsauto.us', role: 'Technician', org: 'Bob’s Auto', active: true },
    { name: 'Rosa Delgado', email: 'rosa@bobsauto.us', role: 'Technician', org: 'Bob’s Auto', active: true },
    { name: 'Kristofer DeMauro', email: 'kdemauro@mercy-regional.com', role: 'Customer (Mercy)', org: 'Mercy Regional EMS', active: true },
    { name: 'Aaron Whitley', email: 'awhitley@mercy-regional.com', role: 'Customer (Mercy)', org: 'Mercy Regional EMS', active: true },
    { name: 'Pam Ostrander', email: 'postrander@mercy-regional.com', role: 'Customer (Mercy)', org: 'Mercy Regional EMS', active: false },
]
const TECHS = ['D. Carter', 'M. Reyes', 'R. Delgado']

// ---------- the fleet ----------

const FIRST = ['Travis', 'Dana', 'Marcus', 'Holly', 'Jared', 'Renee', 'Cole', 'Tasha', 'Brent', 'Maria', 'Kyle', 'Erin', 'Doug', 'Lacey', 'Omar', 'Beth', 'Chad', 'Nina', 'Ray', 'Jill', 'Tony', 'Kara', 'Wes', 'Lena', 'Gus']
const LAST = ['Whitfield', 'Okafor', 'Bryant', 'Sims', 'Calhoun', 'Pratt', 'Mendoza', 'Tilley', 'Vaughn', 'Ross', 'Keating', 'Dunn', 'Albright', 'Pace', 'Norwood', 'Hale', 'Briggs', 'Stout', 'Lund', 'Mott', 'Frey', 'Bishop', 'Crane', 'Ward', 'Yates']

type Template = { chassis: string, engine: string, body: string, parts: string, cls: string }
const many = (n: number, t: Template) => Array.from({ length: n }, () => t)
const AMBULANCES = [
    ...many(2, { chassis: 'Ford Transit 250', engine: '3.7L V6 Gas', body: 'van', parts: 'transit37', cls: 'Type II Ambulance' }),
    ...many(11, { chassis: 'Ford Transit 250', engine: '3.5L EcoBoost V6', body: 'van', parts: 'transit35', cls: 'Type II Ambulance' }),
    ...many(3, { chassis: 'Ford E-450', engine: '6.8L V10 Gas', body: 'box', parts: 'e68', cls: 'Type III Ambulance' }),
    ...many(15, { chassis: 'Ford E-450', engine: '7.3L V8 Gas', body: 'box', parts: 'e73', cls: 'Type III Ambulance' }),
]
const SUPPORT = [
    ...many(4, { chassis: 'Ford Explorer', engine: '3.3L V6', body: 'suv', parts: 'support', cls: 'Supervisor / QRV' }),
    ...many(3, { chassis: 'Ford Expedition SSV', engine: '3.5L EcoBoost V6', body: 'suv', parts: 'support', cls: 'Command Unit' }),
    ...many(4, { chassis: 'Ford F-250', engine: '7.3L V8 Gas', body: 'pickup', parts: 'e73', cls: 'Support / Logistics' }),
    ...many(3, { chassis: 'Ford F-150', engine: '5.0L V8', body: 'pickup', parts: 'support', cls: 'Support' }),
    ...many(2, { chassis: 'Ford Transit Connect', engine: '2.0L I4', body: 'van', parts: 'support', cls: 'Supply Van' }),
    ...many(3, { chassis: 'Ford E-350 Box', engine: '7.3L V8 Gas', body: 'box', parts: 'e73', cls: 'Equipment / Supply' }),
]

const OOS_REASONS = [
    'Transmission slipping under load — towed to Ford dealer for diagnosis.',
    'Front-end collision damage (minor) — awaiting body shop estimate.',
]
const TECH_NOTES = [
    'Right rear tire showing inner-edge wear — monitor next visit.',
    'Small oil seep at valve cover gasket; recheck next visit.',
    'Wiper blades streaking — recommend replacement.',
    'Rear module door hinge stiff even after lube; may need bushing.',
    'Battery tested weak (412 CCA); recommend replacement before winter.',
    'Brake fluid slightly dark — suggest flush at next inspection.',
]
const NOTE_TEXT = [
    { author: 'Kristofer DeMauro', message: 'Crew reports a squeal from the front brakes on hard stops. Please look at it on the next visit.' },
    { author: 'Dale Carter', message: 'Unit was on a call at the scheduled time — moved to the make-up window.' },
    { author: 'Miguel Reyes', message: 'Replaced driver-side marker bulb while on site (no charge).' },
    { author: 'Aaron Whitley', message: 'This unit is moving to St. Francis next month; keep it on the Owasso route until then.' },
    { author: 'Rosa Delgado', message: 'Check-engine light on at arrival — code P0456 (EVAP small leak). Gas cap reseated, light cleared.' },
    { author: 'Kristofer DeMauro', message: 'Please prioritize this one; it is our backup for the Vinita station this week.' },
    { author: 'Dale Carter', message: 'Washer fluid reservoir cracked — part ordered, will replace next visit.' },
    { author: 'Jimmy Gramblin', message: 'Added to the quarterly air-filter sweep list.' },
]
const REQUEST_REASONS = [
    'Concern: noise / leak / warning light',
    'Tire issue',
    'Standard monthly service (early)',
    'Air filter — quarterly sweep',
]

const slots: string[] = []
STATIONS.forEach(s => { for (let i = 0; i < s.units; i++) slots.push(s.id) })
const templates = [...AMBULANCES, ...SUPPORT]
const order = templates.map((t, i) => ({ t, k: r() + (i < AMBULANCES.length ? 0 : 0.08) })).sort((a, b) => a.k - b.k).map(x => x.t)

let amb = 100, sup = 200, invoiceNo = 1400
const vehicles: Record<string, unknown>[] = []
const records: Record<string, unknown>[] = []
const invoices: Record<string, unknown>[] = []
const inspections: Record<string, unknown>[] = []

order.forEach((t, i) => {
    const isAmb = t.cls.includes('Ambulance')
    const unit = isAmb ? `M-${++amb}` : `S-${++sup}`
    const year = 2018 + Math.floor(r() * 8)
    const miles = 18000 + Math.floor(r() * 150000)
    const roll = r()
    // How long ago the last visit was: most are current, some are due, a few are overdue
    const lastDays = roll < 0.1 ? 33 + Math.floor(r() * 25) : roll < 0.26 ? 22 + Math.floor(r() * 7) : Math.floor(r() * 20)
    const outOfService = roll >= 0.26 && roll < 0.30
    const contact = roll >= 0.30 && roll < 0.34
    const driver = `${pick(FIRST)} ${pick(LAST)}`
    const vin = `1FD${unit.replace('-', '')}${String(Math.floor(r() * 1e10)).padStart(11, '0')}`.slice(0, 17).toUpperCase()

    vehicles.push({
        id: unit, unit, chassis: t.chassis, engine: t.engine, body: t.body, vehicleClass: t.cls, year, miles, vin,
        stationId: slots[i], partsSpecId: t.parts, driver, slack: '@' + driver.toLowerCase().replace(' ', '.'),
        driverContactIssue: contact, outOfService, outOfServiceReason: outOfService ? OOS_REASONS[i % OOS_REASONS.length] : ''
    })

    // Six monthly visits, newest first; the air filter every third visit, the Transit cabin filter every sixth
    const last = addDays(TODAY, -lastDays)
    for (let h = 0; h < 6; h++) {
        const at = new Date(last); at.setUTCMonth(at.getUTCMonth() - h)
        const m = Math.max(5000, miles - h * (900 + Math.floor(r() * 600)))
        const air = (h + i) % 3 === 0
        const cabin = t.parts.startsWith('transit') && (h + i) % 6 === 0
        const id = `sr-${unit}-${h}`
        records.push({
            id, vehicleId: unit, servicedAt: at, miles: m, technician: TECHS[(h + i) % TECHS.length],
            items: ['Oil & filter', 'Fluids checked', 'Tires set to sidewall PSI', 'Latches & hinges lubed', 'Lights inspected', 'Washer fluid topped',
                ...(air ? ['Engine air filter — date/mileage marked on housing (silver marker)'] : []), ...(cabin ? ['Cabin air filter'] : [])],
            airFilterChanged: air, cabinFilterChanged: cabin,
            techNote: h === 0 && outOfService ? 'Found unable to respond — Fleet Manager notified immediately (918-637-0509).' : r() > 0.9 ? pick(TECH_NOTES) : ''
        })
        if (h < 4) {
            const rate = PARTS.find(p => p.id === t.parts)!.serviceRate
            invoices.push({
                id: `inv-${unit}-${h}`, invoiceNumber: `INV-${at.getUTCFullYear()}-${String(invoiceNo++).padStart(4, '0')}`,
                vehicleId: unit, stationId: slots[i], serviceRecordId: id, issuedAt: addDays(at, 1),
                description: air ? 'Monthly service + engine air filter' : 'Monthly mobile service',
                amount: rate + (air ? 38 : 0),
                // The current cycle's invoices are submitted; earlier ones are paid
                status: h === 0 ? 'Submitted' : 'Paid'
            })
        }
    }

    for (let k = 0; k < 2; k++) {
        const at = addDays(TODAY, -(80 + (i % 20) + k * 365))
        inspections.push({
            id: `ins-${unit}-${k}`, vehicleId: unit, inspectedAt: at, inspectionType: 'Annual safety inspection',
            result: k === 1 && i % 9 === 0 ? 'Pass w/ advisory' : 'Pass',
            brakes: `${6 + (i % 4) + k * 2}/32 front · ${5 + (i % 5) + k}/32 rear`, tires: `${7 + (i % 5) + k}/32 avg`
        })
    }
})

// Make sure a couple of drivers need new contact details, so that flow can be tried
for (const k of [12, 37]) if (!vehicles[k]!.outOfService) vehicles[k]!.driverContactIssue = true

// ---------- write the migration ----------

sql.push(
    `-- Test data for the Mercy Fleet portal, generated by scripts/generate-test-data.ts`,
    `-- for ${TODAY.toISOString().slice(0, 10)}. Regenerate with: bun run test-data`,
    '',
    '-- Remove the sample rows the first version of the portal saved, in its older shape',
    'DELETE FROM Vehicle WHERE "miles" >= 0 WITH REFRESH;',
    `DELETE FROM StaffMember WHERE ${STAFF.map(s => `"id" = ${lit(s.email)}`).join(' OR ')} WITH REFRESH;`,
)

section('Service contract')
// The current route cycle started on the Monday 10 days ago or earlier, so today is mid-cycle
const cycleStart = addDays(TODAY, -10)
while (cycleStart.getUTCDay() !== 1) cycleStart.setUTCDate(cycleStart.getUTCDate() - 1)
insert('ServiceContract', {
    id: 'mercy-regional-ems', customerName: 'Mercy Regional EMS', providerName: 'Bob’s Auto',
    providerPhone: '918.358.3778', providerAddress: '409 S C Ave, Cleveland OK 74020',
    cycleStart, cycleDays: 28, serviceIntervalDays: 30, airFilterIntervalDays: 90, cabinFilterIntervalDays: 180,
    oilGrade: 'Synthetic Blend 5W-30', oilBrand: 'Motorcraft (or equivalent)', oilSpec: 'Ford WSS-M2C171-F1', oilNote: 'Refill to factory level specification',
    services: SERVICES,
    decalNote: 'Next-service decal affixed inside upper driver’s windshield',
    markerNote: 'Air-filter change date + mileage written on housing in silver marker',
    airFilterCharge: 38,
    fleetManagerName: 'Kristofer DeMauro', fleetManagerTitle: 'Fleet Manager, Mercy Regional EMS', fleetManagerPhone: '918-637-0509', fleetManagerEmail: 'kdemauro@mercy-regional.com',
    scheduleNotes: [
        'Owasso anchors the month — two Sat-night/Sun batches per the RFP; 18 units split across the weekend.',
        'Near sites run weeknights (Tulsa, Sand Springs, Glenpool); far rural sites are daytime hauls (Vinita, Cleora).',
        'Week 4 stays light — it absorbs units that were out on their scheduled date, plus invoicing and the DEQ used-oil run.',
        'Quarterly: engine air filters (date/mileage in silver marker). Semiannual: Transit cabin filters.',
    ],
    perUnitTimeNote: '~30–45 min per unit (oil + filter + tire/fluid/light check, hinge lube, washer fill, window decal). One tech ≈ 10–16 units per shift.'
})

section('Stations')
STATIONS.forEach(({ units, ...s }, i) => insert('Station', { ...s, sortOrder: i + 1 }))

section('Parts specs')
PARTS.forEach(p => insert('PartsSpec', p))

section('Technical service bulletins')
BULLETINS.forEach(b => insert('Bulletin', b))

section('Route cycle')
SCHEDULE.forEach((d, i) => insert('ScheduleDay', {
    id: `day-${String(i + 1).padStart(2, '0')}`, cycleDay: i + 1, kind: d.kind, label: d.label ?? 'Off',
    stationId: d.stationId ?? '', title: d.title ?? 'Off', timeWindow: d.timeWindow ?? '', detail: d.detail ?? ''
}))

section('Staff')
STAFF.forEach(s => insert('StaffMember', { id: s.email.toLowerCase(), ...s }))

section('Vehicles')
vehicles.forEach(v => insert('Vehicle', v))

section('Service records')
records.forEach(x => insert('ServiceRecord', x))

section('Invoices')
invoices.forEach(x => insert('Invoice', x))

section('Inspection reports')
inspections.forEach(x => insert('InspectionReport', x))

section('Notes')
NOTE_TEXT.forEach((n, k) => {
    const v = vehicles[(k * 7 + 3) % vehicles.length]!
    insert('FleetNote', { id: `note-${k + 1}`, vehicleId: v.id, ...n, createdAt: addDays(TODAY, -(k * 3 + 1)) })
})

section('Service requests')
;[
    { v: 5, reason: REQUEST_REASONS[0], by: 'Kristofer DeMauro', days: 1, status: 'Open' },
    { v: 18, reason: REQUEST_REASONS[1], by: 'Aaron Whitley', days: 2, status: 'Open' },
    { v: 33, reason: REQUEST_REASONS[2], by: 'Kristofer DeMauro', days: 4, status: 'Open' },
    { v: 41, reason: REQUEST_REASONS[3], by: 'Jimmy Gramblin', days: 20, status: 'Completed' },
].forEach((q, k) => insert('ServiceRequest', {
    id: `req-${k + 1}`, vehicleId: vehicles[q.v]!.id, reason: q.reason, requestedBy: q.by, requestedAt: addDays(TODAY, -q.days), status: q.status
}))

section('DEQ disposal log')
for (let k = 0; k < 4; k++) {
    // The cycle-close haul, day 24 of each earlier cycle
    const at = addDays(cycleStart, -28 * (k + 1) + 23)
    const filters = 58 + Math.floor(r() * 9)
    insert('DisposalRecord', {
        id: `deq-${at.toISOString().slice(0, 10)}`, hauledAt: at, oilGallons: 96 + Math.floor(r() * 18), filterCount: filters,
        filterNote: 'drained/crushed', hauler: 'Cleveland Recycling & Oil', manifest: `OK-${String(at.getUTCFullYear()).slice(2)}-0${400 + 50 * (3 - k) + Math.floor(r() * 40)}`, status: 'Complete'
    })
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, sql.join('\n') + '\n')
console.log(`Wrote ${sql.filter(s => s.startsWith('INSERT')).length} rows to ${out} (dates relative to ${TODAY.toISOString().slice(0, 10)})`)
