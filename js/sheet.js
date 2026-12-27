/* =========================================================
   SLEEPING HORROR – fillable character sheet (page 1)
   Formulas come from the sheet itself; traits, perks, ranks and
   mental injuries from the Commando Pocket Book v1.0.
   Character creation and levelling follow Fallout P&P 2.0:
   stats are entered freely (1–10),
   3 tag skills (+20%, 2% per point), a perk every 3 levels,
   HP per level 3 + ½ EN, next level at level×(level+1)/2 × 1000 XP.
   ========================================================= */
(() => {
  const root = document.getElementById('sheet');
  if (!root) return;
  const form = root.querySelector('.csheet');
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const out = k => root.querySelector(`[data-out="${k}"]`);
  const KEY = 'sleeping-horror-sheet-v1';

  /* ---------- rules data ---------- */
  const STATS = [['ST', 'Strength'], ['PE', 'Perception'], ['EN', 'Endurance'], ['CH', 'Charisma'],
    ['IN', 'Intelligence'], ['AG', 'Agility'], ['LK', 'Luck'], ['IT', 'Intuition']];

  const SKILLS = [
    ['sg', 'Small Guns', s => 5 + 4 * s.AG, '5%+(4xAG)'],
    ['bg', 'Big Guns', s => 2 * s.AG, '0%+(2xAG)'],
    ['art', 'Artillery', s => s.PE + s.IN, '0%+(PE+IN)'],
    ['un', 'Unarmed', s => 30 + 2 * (s.AG + s.ST), '30%+(2x(AG+ST))'],
    ['me', 'Melee Weapons', s => 20 + 2 * (s.AG + s.ST), '20%+(2x(AG+ST))'],
    ['th', 'Throwing', s => 4 * s.AG, '0%+(4xAG)'],
    ['fa', 'First Aid', s => 2 * (s.PE + s.AG), '0%+(2x(PE+AG))'],
    ['ex', 'Explosives', s => 5 + s.PE + s.IN, '5%+(PE+IN)'],
    ['doc', 'Doctor', s => 5 + s.PE + s.EN, '5%+(PE+EN)'],
    ['sn', 'Sneak', s => 5 + 3 * s.AG, '5%+(3xAG)'],
    ['lp', 'Lockpick', s => 10 + s.PE + s.AG, '10%+(PE+AG)'],
    ['st', 'Steal', s => 3 * s.AG, '0%+(3xAG)'],
    ['tr', 'Traps', s => 10 + s.PE + s.AG, '10%+(PE+AG)'],
    ['sc', 'Science, Chemistry', s => 3 * s.IN + s.PE, '0%+(3xIN+PE)'],
    ['stc', 'Science, Tech', s => 3 * s.IN + s.IT, '0%+(3xIN+IT)'],
    ['rep', 'Repair', s => 3 * s.IN, '0%+(3xIN)'],
    ['pc', 'Pilot, Car & Boat', s => 2 * (s.AG + s.PE), '0%+(2x(AG+PE))'],
    ['pp', 'Pilot, Plane & Helicopter', s => s.AG + s.PE, '0%+(AG+PE)'],
    ['sp', 'Speech', s => 5 * s.CH, '0%+(5xCH)'],
    ['ba', 'Barter', s => 4 * s.CH, '0%+(4xCH)'],
    ['inf', 'Infiltration', s => 3 * (s.CH + s.IN), '0%+(3x(CH+IN))'],
    ['ga', 'Gambling', s => 4 * s.LK, '0%+(4xLK)'],
    ['od', 'Outdoorsman', s => 2 * (s.EN + s.IN), '0%+(2x(EN+IN))'],
    ['wp', 'Willpower', s => 5 + 2 * s.IT, '5%+(2xIT)'],
    ['sk', 'Silent Kill', s => 5 + 2 * s.AG, '5%+(2xAG)']
  ];
  const SKILL = Object.fromEntries(SKILLS.map(([id, name]) => [id, name]));
  const COMBAT = ['me', 'un', 'sg', 'bg'];

  const SECONDARY = [
    ['ap', 'Action Points', '5 +½ AG', ''],
    ['carry', 'Carry Weight', '25 lbs+25xST', ' lbs'],
    ['melee', 'Melee Damage', 'ST-5, no less than 1', ''],
    ['poison', 'Poison Resistance', '5xEN', '%'],
    ['rad', 'Radiation Resistance', '2xEN', '%'],
    ['elec', 'Electricity Resistance', '', '%', true],
    ['gas', 'Gas Resistance', '', '%', true],
    ['psy', 'Psychic Resistance', '2xIT', '%'],
    ['seq', 'Sequence', '2xPE', ''],
    ['hr', 'Healing Rate', '1/3 EN round down', ''],
    ['crit', 'Critical Chance', 'LK', '%']
  ];

  const RANKS = [['Recruit', 1], ['Trooper', 1.05], ['Lance Corporal', 1.1], ['Corporal', 1.15], ['Sergeant', 1.15],
    ['Staff Sergeant', 1.2], ['Squadron Sergeant Major', 1.2], ['Regimental Sergeant Major', 1.2],
    ['Second Lieutenant', 1.25], ['Lieutenant', 1.25], ['Major', 1.3], ['Lieutenant Colonel', 1.35],
    ['Colonel', 1.4], ['Brigadier', 1.5]];

  // mental injuries: effects are cumulative
  const MENTAL = [
    ['None', {}],
    ['1 – Shivers on the first day', {}],
    ['2 – Intermittent immersion in thoughts', {}],
    ['3 – Mild anxiety', { sp: -5 }],
    ['4 – Recurrent nightmares', { IN: -1 }],
    ['5 – Mild paranoia, fear', { sp: -10 }],
    ['6 – Panic attacks', { PE: -2, CH: -2, hp: -5 }],
    ['7 – Sleep paralysis, paranoia', { AG: -2, IN: -2 }],
    ['8 – Constant terror, self-harm', { sp: -60, hp: -10 }],
    ['9 – Schizophrenia: unable to eat, dying', { hp: -30 }],
    ['10 – Beyond all hope, death', {}]
  ];

  // lasting injuries from the Critical Tables and the special unarmed attacks
  // stat = modifiers, blind = PE reduced to 1, hand = which hand can no longer hold anything
  const INJURIES = [
    { id: 'arm-l', name: 'Crippled left arm', hand: 'l', text: 'Anything held in the left hand is dropped; no weapons or items that need two hands.' },
    { id: 'arm-r', name: 'Crippled right arm', hand: 'r', text: 'Anything held in the right hand is dropped; no weapons or items that need two hands.' },
    { id: 'leg-l', name: 'Crippled left leg', legs: true, text: 'Down on one knee; action points are halved.' },
    { id: 'leg-r', name: 'Crippled right leg', legs: true, text: 'Down on one knee; action points are halved.' },
    { id: 'shoulder', name: 'Dislocated shoulder', text: 'The arm is crippled until it is twisted back into place with First Aid.' },
    { id: 'blind', name: 'Blindness (both eyes)', blind: true, text: 'PE is reduced to 1. Permanent damage to the eyes.' },
    { id: 'eye', name: 'Blinded eye', text: 'One eye blinded permanently (Eye-piercing strike).' },
    { id: 'skull', name: 'Fractured skull', stat: { PE: -5 }, text: '−5 PE for 1d10 rounds.' },
    { id: 'head', name: 'Head trauma', text: 'Hinders perception and normal activities for 1d10 rounds.' },
    { id: 'bleed', name: 'Bleeding', text: '1d6 damage per round for 1d4 rounds.' },
    { id: 'uncon', name: 'Unconscious', text: 'Out for 1d4 rounds.' }
  ];
  const INJ_BY = Object.fromEntries(INJURIES.map(x => [x.id, x]));
  // mental damage symptoms and effects, page 35 (effects are cumulative)
  const MENTAL_TEXT = [
    '',
    'Shivers on the first day. No effect.',
    'Intermittent immersion in thoughts. No effect.',
    'Mild anxiety in a stressful situation: −5% Speech.',
    'Recurrent nightmares: −1 IN.',
    'Mild paranoia, fear: −10% Speech.',
    'Panic attacks and the need to avoid human contact: −2 PE, −2 CH, −5 HP.',
    'Sleep paralysis, paranoia: −2 AG, −2 IN.',
    'Constant terror, inability to communicate, self-harm: −60% Speech, −10 HP.',
    'Schizophrenia, highly suicidal. Unable to eat, dying: −30 HP.',
    'Suicidal, homicidal if contacted. Beyond all hope, death.'
  ];
  const allSkills =(M, v, src) => SKILLS.forEach(([id]) => M.skill(id, v, src));
  const TRAITS = [
    ['', '— No trait —', 'Traits are optional. A character can pick only one.'],
    ['fastmeta', 'Fast Metabolism', '+2 Healing Rate.', (M, n) => M.sec('hr', 2, n)],
    ['bruiser', 'Bruiser', '+2 Strength, −2 Action Points.', (M, n) => { M.stat('ST', 2, n); M.sec('ap', -2, n); }],
    ['smallframe', 'Small Frame', '+1 Agility, Carry Weight is 25 + 15 lbs × ST.', (M, n) => { M.stat('AG', 1, n); M.flag.smallFrame = true; }],
    ['onehander', 'One Hander', '+20% to hit with one-handed weapons, −40% with two-handed ones.'],
    ['gunartist', 'Gun Artist', 'Attacks do 25% less damage, +10% Critical Chance.', (M, n) => M.sec('crit', 10, n)],
    ['kamikaze', 'Kamikaze', 'No natural Armor Class (only armor counts), +5 Sequence.', (M, n) => { M.flag.kamikaze = true; M.sec('seq', 5, n); }],
    ['ironfists', 'Iron Fists', '+4 Melee Damage; your criticals do half damage.', (M, n) => M.sec('melee', 4, n)],
    ['fastshot', 'Fast Shot', 'All ranged weapons cost 1 AP less, but no targeted shots.'],
    ['bloodymess', 'Bloody Mess', 'People around you always die in the most dramatic way.'],
    ['jinxed', 'Jinxed', 'Failures in combat are 50% more likely to become critical failures, for everyone.'],
    ['goodnatured', 'Good Natured', '+20% First Aid, Doctor, Speech and Barter; −10% Melee, Unarmed, Small and Big Guns.',
      (M, n) => { ['fa', 'doc', 'sp', 'ba'].forEach(id => M.skill(id, 20, n)); COMBAT.forEach(id => M.skill(id, -10, n)); }],
    ['chemreliant', 'Chem Reliant', 'Twice as likely to get addicted, recover in half the time.'],
    ['chemresistant', 'Chem Resistant', 'Chems last half as long; half the chance of addiction.'],
    ['nightperson', 'Night Person', '−1 IN and PE by day (06:01–18:00), +1 by night.', (M, n, st) => {
      const d = st.time === 'night' ? 1 : -1; M.stat('IN', d, n); M.stat('PE', d, n); }],
    ['skilled', 'Skilled', '+10% to all skills, +5 skill points per level, but a perk one level later.',
      (M, n) => { allSkills(M, 10, n); M.spLvl(5, n); M.flag.perkEvery = 1; }],
    ['gifted', 'Gifted', '+1 to every statistic, but −10% to all skills and −5 skill points per level.',
      (M, n) => { M.flag.gifted = true; STATS.forEach(([k]) => M.stat(k, 1, n)); allSkills(M, -10, n); M.spLvl(-5, n); }],
    ['sexappeal', 'Sex Appeal', 'Opposite sex: +1 CH for reactions, +40% Speech and Barter. Same sex: the reverse.'],
    ['knowledge', 'Knowledge Wizard', '+15% Science (both), Repair and Lockpick, −1 Perception.',
      (M, n) => { ['sc', 'stc', 'rep', 'lp'].forEach(id => M.skill(id, 15, n)); M.stat('PE', -1, n); }],
    ['hamfisted', 'Ham Fisted', 'Free tag skill in Unarmed; −20% Small and Big Guns, First Aid, Doctor, Repair, Science and Lockpick (not below 0%).',
      (M, n) => { M.flag.hamFisted = true; ['sg', 'bg', 'fa', 'doc', 'rep', 'sc', 'stc', 'lp'].forEach(id => M.skill(id, -20, n)); }],
    ['roughlife', 'Rough Life', '+1 CH and EN, +15% Infiltration and Willpower, −10% Barter, First Aid and Doctor.',
      (M, n) => { M.stat('CH', 1, n); M.stat('EN', 1, n); M.skill('inf', 15, n); M.skill('wp', 15, n); ['ba', 'fa', 'doc'].forEach(id => M.skill(id, -10, n)); }]
  ].map(([id, name, text, fx]) => ({ id, name, text, fx }));
  const TRAIT = Object.fromEntries(TRAITS.map(t => [t.id, t]));

  // perks: [name, level, ranks, requirements, short effect, effect fn(M, rank, entry, name)]
  // requirements: stat minimums, s: skills, any: one of skills, max: stat maximums, below: stat under racial max, karma
  const P = [
    ['Action Boy (or Girl)', 12, 2, { AG: 5 }, '+1 Action Point per rank.', (M, r, e, n) => M.sec('ap', r, n)],
    ['Adrenaline Rush', 6, 1, { max: { ST: 9 } }, '+1 ST when HP drop below 50%.'],
    ['Animal Friend', 9, 1, { IN: 5, s: { od: 25 } }, 'Animals will not attack you unless provoked.'],
    ['Awareness', 3, 1, { PE: 5 }, 'See exact HP and weapon of a critter.'],
    ['Bend the Rules', 1, 1, { LK: 6 }, 'Your next perk ignores all restrictions.'],
    ['Better Criticals', 9, 1, { PE: 6, LK: 6, AG: 4 }, 'Criticals do 150% damage, +50% limb damage chance.'],
    ['Bluff Master', 8, 1, { CH: 3 }, 'Automatically talk your way out when caught stealing.'],
    ['Bone Head', 7, 2, { ST: 7 }, '50% / 75% chance to avoid being knocked out.'],
    ['Bonus HtH Attacks', 15, 1, { AG: 6 }, 'HtH and Melee attacks cost 1 AP less.'],
    ['Bonus HtH Damage', 3, 3, { AG: 6, ST: 6 }, '+2 Melee Damage per rank.', (M, r, e, n) => M.sec('melee', 2 * r, n)],
    ['Bonus Move', 6, 2, { AG: 5 }, '+2 free hexes of movement per rank.'],
    ['Bonus Ranged Damage', 6, 2, { AG: 6, LK: 6 }, '+2 damage per bullet per rank.'],
    ['Bonus Rate of Fire', 15, 1, { AG: 7, IN: 6, PE: 6 }, 'Ranged attacks cost 1 AP less.'],
    ['Bracing', 4, 1, { ST: 7, s: { bg: 80 } }, 'Tripod bonus when holding a weapon by hand.'],
    ['Brown Noser', 2, 2, { CH: 5, IN: 6 }, '+1 CH per rank for reactions with authority.'],
    ['Cautious Nature', 3, 1, { PE: 6 }, '+3 PE when placing random encounters.'],
    ['Comprehension', 3, 1, { IN: 6 }, '+1 language point and +3% from skill books.'],
    ['Crazy Bomber', 9, 1, { IN: 6, s: { tr: 60 } }, 'A failed explosive resets instead of going off.'],
    ['Cult of Personality', 12, 1, { CH: 10 }, 'Wrong karma gives a positive modifier.'],
    ['Demolition Expert', 9, 1, { AG: 4, s: { ex: 90 } }, 'Your explosives do +50% damage and always go off on time.'],
    ['Die Hard', 2, 1, { EN: 6, s: { fa: 40 } }, '+5 DT to all damage below 20% HP.'],
    ['Divine Favor', 14, 1, { CH: 8 }, 'Re-roll one failed roll every 24 hours.'],
    ['Boris the Bulletdodger', 9, 2, { AG: 6 }, '+5 Armor Class per rank.', (M, r, e, n) => M.ac(5 * r, n)],
    ['Dolphin', 6, 2, { EN: 8, ST: 6 }, '+1 min breath per rank, AG debuffs reduced by 1.'],
    ['Driving City Style', 9, 1, { PE: 6, AG: 5 }, '+30% Pilot, +2 to stat rolls behind the wheel.', (M, r, e, n) => M.skill('pc', 30, n)],
    ['Drunken Master', 3, 1, { s: { un: 60 } }, '+20% Unarmed when drunk.'],
    ['Earlier Sequence', 3, 3, { PE: 6 }, '+2 Sequence per rank.', (M, r, e, n) => M.sec('seq', 2 * r, n)],
    ['Educated', 6, 3, { IN: 6 }, '+2 skill points per rank on every new level.', (M, r, e, n, L) => M.sp(2 * r * Math.max(0, L - e.at), n)],
    ['Empathy', 6, 1, { PE: 7, IN: 5 }, 'The GM warns you when dialogue may go wrong.'],
    ['Explorer', 9, 1, {}, 'More strange encounters and items.'],
    ['Faster Healing', 3, 3, { EN: 6 }, '+2 Healing Rate per rank.', (M, r, e, n) => M.sec('hr', 2 * r, n)],
    ['Flexible', 4, 1, { AG: 6, s: { sn: 60 } }, 'Changing stance costs 1 AP.'],
    ['Fucking Hippie', 9, 1, { EN: 5 }, 'Half the addiction chance and withdrawal time.'],
    ['Fortune Finder', 6, 1, { LK: 8 }, 'Random encounters yield more money.'],
    ...STATS.map(([k, n]) => ['Gain ' + n, 12, 1, { below: k }, `+1 ${n} permanently.`, (M, r, e, nm) => M.stat(k, 1, nm)]),
    ['Gambler', 6, 1, { s: { ga: 50 } }, '+20% Gambling.', (M, r, e, n) => M.skill('ga', 20, n)],
    ['Ghost', 6, 1, { s: { sn: 60 } }, '+20% Sneak in darkness or at night.'],
    ['Forward Allowance', 3, 1, { AG: 6, any: [['sg', 'bg'], 40] }, 'No −10% when firing from a moving vehicle.'],
    ['Harmless', 6, 1, { s: { st: 50 }, karma: 50 }, '+20% Steal.', (M, r, e, n) => M.skill('st', 20, n)],
    ['Healer', 3, 2, { PE: 7, AG: 6, IN: 5, s: { fa: 40 } }, 'First Aid and Doctor heal +1d6+4 HP per rank.'],
    ['Heave Ho!', 6, 3, {}, '+2 ST per rank for throwing range.'],
    ['I Want It Now', 9, 1, {}, 'Immediately gain enough XP for the next level.'],
    ['Hit the Deck!', 4, 1, { AG: 6 }, 'Half damage from ranged explosives.'],
    ['HtH Evade', 12, 1, { s: { un: 75 } }, 'Empty-handed: +3 AC per unused AP.'],
    ['Jolly Roger', 9, 1, { EN: 7, s: { pc: 75 } }, '+30% Pilot, Car & Boat; no penalties for weapons on water.', (M, r, e, n) => M.skill('pc', 30, n)],
    ['Bed Infiltrator', 3, 1, { EN: 5, AG: 5 }, '50% chance to hear secrets.'],
    ['Karma Beacon', 9, 1, { CH: 6 }, 'Karma doubled for reactions.'],
    ['Leadfoot', 3, 1, { PE: 6, AG: 6, s: { pc: 60 } }, 'Land vehicles go 25% over top speed.'],
    ['Leader', 4, 1, { CH: 6 }, 'Party within 10 hexes: +1 AG and +5 AC (not you).'],
    ['Lifegiver', 12, 2, { EN: 4 }, '+4 HP per rank on every new level.', (M, r, e, n, L) => M.hp(4 * r * Math.max(0, L - e.at), n)],
    ['Light Step', 9, 1, { AG: 5, LK: 5 }, '+4 AG against triggering traps.'],
    ['Mr. H. Lecter', 12, 1, { s: { doc: 60 } }, '+10% Doctor, +5 damage to living creatures.', (M, r, e, n) => M.skill('doc', 10, n)],
    ['Lone Wolf', 4, 1, { max: { CH: 4 }, s: { od: 50 } }, '+10% to all skills 10+ hexes from the party.'],
    ['Master Thief', 12, 1, { s: { lp: 50, st: 50 } }, '+15% Lockpick and Steal.', (M, r, e, n) => { M.skill('lp', 15, n); M.skill('st', 15, n); }],
    ['Master Trader', 9, 1, { CH: 7, s: { ba: 60 } }, '+30% Barter.', (M, r, e, n) => M.skill('ba', 30, n)],
    ['Medic', 12, 1, { any: [['fa', 'doc'], 40] }, '+10% First Aid and Doctor.', (M, r, e, n) => { M.skill('fa', 10, n); M.skill('doc', 10, n); }],
    ['Mental Block', 15, 1, {}, '+1 PE for combat range and finding traps.'],
    ['More Criticals', 6, 3, { LK: 6 }, '+5% Critical Chance per rank.', (M, r, e, n) => M.sec('crit', 5 * r, n)],
    ['Mr. Fixit', 12, 1, { any: [['rep', 'stc'], 40] }, '+10% Repair and Science, Tech.', (M, r, e, n) => { M.skill('rep', 10, n); M.skill('stc', 10, n); }],
    ['Changing Winds', 9, 1, {}, 'Swap your trait for another one.'],
    ['Mysterious Stranger', 9, 1, { LK: 4 }, 'Chance of a temporary ally (30% + 2×LK).'],
    ['Negotiator', 6, 1, { s: { ba: 50, sp: 50 } }, '+10% Speech and Barter.', (M, r, e, n) => { M.skill('sp', 10, n); M.skill('ba', 10, n); }],
    ['Night Animal', 3, 1, { PE: 6 }, 'Darkness penalties halved.'],
    ['Pack Rat', 6, 2, {}, '+10 lbs Carry Weight per rank.', (M, r, e, n) => M.sec('carry', 10 * r, n)],
    ['Pathfinder', 6, 1, { EN: 6, s: { od: 60 } }, 'Travel time −25%.'],
    ['Pickpocket', 15, 1, { AG: 8, s: { st: 80 } }, '+25% Steal from characters.'],
    ['Presence', 6, 3, { CH: 6 }, '+1 CH for reactions per rank; adds CH × rank to Infiltration.', (M, r, e, n) => M.skill('inf', s => s.CH * r, n)],
    ['Deathbuoy', 9, 1, { s: { bg: 75 } }, '+5 damage with fire weapons.'],
    ['Quick Pockets', 3, 1, { AG: 5 }, 'Swapping equipment costs 2 AP.'],
    ['Quick Bounce', 6, 1, { AG: 5 }, 'Standing up costs 1 AP.'],
    ['Gas Resistance', 6, 2, { EN: 6, IN: 4 }, '+10% Gas Resistance per rank.', (M, r, e, n) => M.sec('gas', 10 * r, n)],
    ['Fucking Boy Scout', 6, 1, { PE: 6 }, '+15% Outdoorsman.', (M, r, e, n) => M.skill('od', 15, n)],
    ['Red Baron', 9, 1, { PE: 7, AG: 6 }, '+25% Pilot, Plane & Helicopter.', (M, r, e, n) => M.skill('pp', 25, n)],
    ['Road Warrior', 12, 1, { IN: 6, s: { pc: 60 } }, 'No penalties for driving and shooting.'],
    ['Salesman', 6, 1, { s: { ba: 50 } }, '+20% Barter.', (M, r, e, n) => M.skill('ba', 20, n)],
    ['Wanderer', 3, 1, { PE: 7 }, 'See further in the wilderness; maps are easier.'],
    ['Sharpshooter', 9, 2, { PE: 7, IN: 6 }, '+2 PE per rank for range modifiers.'],
    ['Silent Death', 18, 1, { AG: 10, s: { sn: 80, un: 80 } }, 'Double HtH/melee damage from behind while sneaking.'],
    ['Silent Running', 6, 1, { AG: 6, s: { sn: 50 } }, 'Run and sneak at the same time.'],
    ['Slayer', 24, 1, { AG: 8, ST: 8, s: { un: 80 } }, 'HtH criticals with a 1d10 roll against Luck.'],
    ['Smooth Talker', 3, 3, { IN: 4 }, '+1 IN per rank when smooth-talking.'],
    ['Immunity Enhancer', 6, 1, { EN: 3 }, '+25% Poison and Gas Resistance.', (M, r, e, n) => { M.sec('poison', 25, n); M.sec('gas', 25, n); }],
    ['Sniper', 24, 1, { AG: 8, PE: 8, s: { sg: 80 } }, 'Ranged criticals with a 1d10 roll against Luck.'],
    ['Speaker', 9, 1, { s: { sp: 50 } }, '+20% Speech.', (M, r, e, n) => M.skill('sp', 20, n)],
    ['Lightning-Fast First Aid', 3, 1, { AG: 6, s: { fa: 75, doc: 50 } }, 'First Aid costs 5 AP and half the time.'],
    ['Stonewall', 3, 1, { ST: 6 }, '50% chance to avoid knockdown.'],
    ['Strong Back', 3, 2, { ST: 6, EN: 6 }, '+50 lbs Carry Weight per rank.', (M, r, e, n) => M.sec('carry', 50 * r, n)],
    ['Strong Mind', 3, 1, { IT: 4, s: { wp: 35 } }, '+10% Willpower and Infiltration.', (M, r, e, n) => { M.skill('wp', 10, n); M.skill('inf', 10, n); }],
    ['Riding the Devil', 6, 2, { ST: 6, EN: 6, AG: 6 }, '−25% falling and crash damage, +10% Pilot, Car & Boat per rank.', (M, r, e, n) => M.skill('pc', 10 * r, n)],
    ['Survivalist', 3, 1, { EN: 6, IN: 6, s: { od: 40 } }, '+25% Outdoorsman; always know north.', (M, r, e, n) => M.skill('od', 25, n)],
    ['Occultist', 6, 1, { IT: 5, s: { wp: 50 } }, '+1 Luck, +10% Willpower.', (M, r, e, n) => { M.stat('LK', 1, n); M.skill('wp', 10, n); }],
    ['Swift Learner', 3, 3, { IN: 4 }, '+5% to earned XP per rank.', (M, r) => { M.flag.swift = 5 * r; }],
    ['Tag!', 12, 1, {}, 'Pick an additional tag skill.', M => { M.flag.tags += 1; }],
    ['Team Player', 12, 1, { CH: 4 }, '+10% to all skills with the whole party within 10 hexes.'],
    ['Thief', 3, 1, {}, '+10% Sneak, Lockpick, Steal and Traps.', (M, r, e, n) => ['sn', 'lp', 'st', 'tr'].forEach(id => M.skill(id, 10, n))],
    ['Toughness', 3, 1, { EN: 6, LK: 6 }, '+3 Damage Threshold to all damage.', (M, r, e, n) => M.dt(3, n)],
    ['Trench Rat', 4, 1, { AG: 6, s: { sn: 60 } }, 'Move at 1 AP per hex while crouching or prone.'],
    ['True Aim', 5, 1, { PE: 6, s: { art: 60 } }, '+15% Artillery; crews need one soldier less.', (M, r, e, n) => M.skill('art', 15, n)],
    ['Unforgiving Assassin', 12, 1, { AG: 7, s: { sk: 80 } }, '+20% Silent Kill, +2 damage to Commando Training attacks.', (M, r, e, n) => M.skill('sk', 20, n)],
    ['Weapon Handling', 12, 1, { AG: 5 }, '+3 ST for weapon strength requirements.'],
    ['Military Monkey', 6, 1, { EN: 7, ST: 6 }, 'Climbing difficulties eased by 3 AG.'],
    ['Fortress of Serenity', 9, 1, { IT: 5, s: { wp: 60 } }, '+20% Psychic Resistance, +2 mental points.', (M, r, e, n) => { M.sec('psy', 20, n); M.mp(2, n); }]
  ];
  // karmic and honorary perks (rulebook pages 46–51): earned in play, so they never use up the perks from levels.
  // stat/skill/sec/hp/ac = bonus, dt = {N|F|E: [DT, DR%]}; tiers = Level 1–3 (d100 total 0–100, 101–200, 201–300), on = only while switched on;
  // need = requirements the sheet can check (statistic, s = skill %, karma = at most, above = karma more than,
  // fluent = [how many languages, at least at this level], addict = drug addictions listed; without them the perk has no effect), req = the same in words
  const EARNED = [
    { id: 'blood-frenzy', name: 'Blood Frenzy', on: true, text: 'Below 50% HP: +3 Melee Damage and DT/DR 1/10 against normal damage.', sec: { melee: 3 }, dt: { N: [1, 10] } },
    { id: 'whatever-it-may-require', name: 'Whatever It May Require', need: { karma: -50 }, req: 'Karma −50, an innocent person died because of you', text: '+10% Speech.', skill: { sp: 10 } },
    { id: 'cursed', name: 'Cursed', text: '−1 Luck when avoiding bullets, mines or random mishaps.' },
    { id: 'doppelganger', name: 'Doppelgänger', req: 'SAS commando', tiers: ['inf', 'ba', 'st'] },
    { id: 'baba-yaga', name: 'Baba Yaga', req: 'SAS commando', tiers: ['un', 'sn', 'th'] },
    { id: 'violent-nerd', name: 'Violent Nerd', need: { IN: 9 }, req: 'IN 9', tiers: ['ex', 'sc', ['stc', 'art']] },
    { id: 'tactician-of-scorched-earth', name: 'Tactician of Scorched Earth', req: 'over 10 deaths by fire in one battle', text: '+5% Big Guns, +2 fire damage.', skill: { bg: 5 } },
    { id: 'make-things-click', name: 'Make Things Click', tiers: ['ex', 'od', 'tr'] },
    { id: 'the-second-coming', name: 'The Second Coming', req: 'an unexpected near-death experience', text: '+10% Willpower.', skill: { wp: 10 } },
    { id: 'not-on-my-watch', name: 'Not on My Watch', need: { above: 0 }, req: 'Karma above 0', text: '+1 AC for the other players (not NPCs), DT/DR 1/10 against explosive damage.', dt: { E: [1, 10] } },
    { id: 'sadist', name: 'Sadist', text: '+10% Psychic Resistance and Melee Weapons. Bonus trait: Bloody Mess.', skill: { me: 10 }, sec: { psy: 10 } },
    { id: 'knuckle-negotiator', name: 'Knuckle-Negotiator', need: { s: { un: 80 } }, req: 'Unarmed 80%', text: '+20% Unarmed, DT/DR 1/0 against normal damage.', skill: { un: 20 }, dt: { N: [1, 0] } },
    { id: 'war-criminal', name: 'War Criminal', need: { karma: -50 }, req: 'Karma −50 or less', text: '+10% Willpower, +1 Critical Chance, −1 CH.', stat: { CH: -1 }, skill: { wp: 10 }, sec: { crit: 1 } },
    { id: 'minesweeper', name: 'Minesweeper', req: 'survived 5 mines or traps you set off yourself', text: '+5% Traps, +1 Healing Rate, DT/DR 2/10 against explosive damage.', skill: { tr: 5 }, sec: { hr: 1 }, dt: { E: [2, 10] } },
    { id: 'guardian-angel', name: 'Guardian Angel', req: 'saved a teammate below zero HP 5 times', text: '+10% First Aid; it heals 3 HP more and takes 3 minutes less (at least 1).', skill: { fa: 10 } },
    { id: 'cornered-animal', name: 'Cornered Animal', on: true, text: 'Life-threatening close combat against three times as many enemies: +2 AP and +5 Melee Damage for 1d10 rounds.', sec: { ap: 2, melee: 5 } },
    { id: 'overwatch', name: 'Overwatch', need: { s: { sg: 100 } }, req: 'Small Guns 100%', text: '+30 hexes to rifle range, targeted shots cost 1 AP less.' },
    { id: 'silvertongue', name: 'Silvertongue', need: { fluent: [4, 4] }, req: 'speaks four languages fluently', text: '+10% Speech and Infiltration.', skill: { sp: 10, inf: 10 } },
    { id: 'polyamory-of-drugs', name: 'Polyamory of Drugs', need: { addict: 5 }, req: 'dependent on at least five separate drugs or stimulants', text: '+1 AP, −1 EN permanently.', stat: { EN: -1 }, sec: { ap: 1 } },
    { id: 'carmageddon', name: 'Carmageddon', req: 'killed over 10 people by running them over with a vehicle', text: '+10% Pilot, Car & Boat, +5% Psychic Resistance.', skill: { pc: 10 }, sec: { psy: 5 } },
    { id: 'nazi-ambusher', name: 'Nazi Ambusher', text: '+10% Traps, +5% Explosives and Throwing.', skill: { tr: 10, ex: 5, th: 5 } },
    { id: 'off-with-their-heads', name: 'Off With Their Heads', need: { s: { bg: 80 } }, req: 'Big Guns 80%', text: '+1 CH, +10% Big Guns. Bonus trait: Bloody Mess.', stat: { CH: 1 }, skill: { bg: 10 } },
    { id: 'bushcrafter', name: 'Bushcrafter', need: { s: { od: 70 } }, req: 'Outdoorsman 70%', text: '+10% Outdoorsman, +5% Traps and Small Guns.', skill: { od: 10, tr: 5, sg: 5 } },
    { id: 'wiseacre', name: 'Wiseacre', need: { IN: 8 }, req: 'IN 8', text: '−1 CH, +2 language points, +10% Infiltration.', stat: { CH: -1 }, skill: { inf: 10 } },
    { id: 'religious-zealot', name: 'Religious Zealot', text: '+5% Willpower and Artillery, +1d6 concussion damage with grenades, mines, explosives and artillery fire.', skill: { wp: 5, art: 5 } },
    { id: 'a-giant-of-a-man', name: 'A Giant of a Man', need: { ST: 8, EN: 8 }, req: 'EN and ST 8, 190 cm or taller', text: '+10 Hit Points, +1 Melee Damage, −15% Infiltration.', hp: 10, skill: { inf: -15 }, sec: { melee: 1 } },
    { id: 'swindler', name: 'Swindler', need: { karma: -50, s: { st: 60 } }, req: 'Karma −50 or less, Steal 60%', text: '−1 CH, +20% Sneak, +10% Steal. Bonus perk: Bluff Master.', stat: { CH: -1 }, skill: { sn: 20, st: 10 } },
    { id: 'professor', name: 'Professor', need: { fluent: [5, 5] }, req: 'speaks five languages at level 5', text: '+1 LK.', stat: { LK: 1 } },
    { id: 'beaten-but-not-defeated', name: 'Beaten but Not Defeated', text: '+1 Melee Damage, DT/DR 1/0 against normal damage.', sec: { melee: 1 }, dt: { N: [1, 0] } },
    { id: 'coward', name: 'Coward', text: '−2 CH, −20% Speech, +10 AC.', ac: 10, stat: { CH: -2 }, skill: { sp: -20 } },
    { id: 'victoria-cross', medal: true, name: 'Victoria Cross', text: '+2 CH, +20% Speech and Willpower.', stat: { CH: 2 }, skill: { sp: 20, wp: 20 } },
    { id: 'military-medal', medal: true, name: 'Military Medal', text: '+10% Willpower, +5% Speech.', skill: { wp: 10, sp: 5 } },
    { id: 'george-cross', medal: true, name: 'George Cross', text: '+1 CH, +10% Speech and Willpower.', stat: { CH: 1 }, skill: { sp: 10, wp: 10 } },
    { id: 'oak-leaf-of-honor', medal: true, name: 'Oak Leaf of Honor', text: '+5% Psychic Resistance and Speech.', skill: { sp: 5 }, sec: { psy: 5 } },
    { id: 'distinguished-service-order', medal: true, name: 'Distinguished Service Order Medal', text: '+1 CH, +10% Artillery.', stat: { CH: 1 }, skill: { art: 10 } },
    { id: 'star-of-the-silent-war', medal: true, name: 'Star of the Silent War', text: '+1 IT, +10% Willpower.', stat: { IT: 1 }, skill: { wp: 10 } },
    { id: 'military-cross', medal: true, name: 'Military Cross', text: '+1 CH, DT/DR 1/0 against normal damage.', stat: { CH: 1 }, dt: { N: [1, 0] } },
    { id: 'france-and-germany-star', medal: true, name: 'France and Germany Star', text: '+5% Speech.', skill: { sp: 5 } },
    { id: 'crest-of-ultimate-sacrifice', medal: true, name: 'Crest of Ultimate Sacrifice', req: 'survived the merge', text: '+2 IT, −2 CH, +20% Psychic Resistance, +40% Infiltration.', stat: { IT: 2, CH: -2 }, skill: { inf: 40 }, sec: { psy: 20 } }
  ];
  const EARNED_BY = Object.fromEntries(EARNED.map(p => [p.id, p]));
  const tierSkills = (p, n) => p.tiers.slice(0, n).flat();

  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // equipment from the rulebook's Light Armor and Heavy Armor pages
  // ac, w = weight (lbs), st = minimum ST, dt = {N|F|E: [DT, DR%]}, stat/skill = modifiers, note = special
  const GEAR = {
    armor: [
      { id: 'sn42', name: 'Soviet SN-42 (Stalnoi Nagrudnik)', ac: 16, w: 40, st: 9, dt: { N: [3, 30], F: [0, 10], E: [1, 15] }, stat: { AG: -1 } },
      { id: 'mrc', name: 'British MRC Vest', ac: 13, w: 20, st: 7, dt: { N: [2, 20], F: [0, 10], E: [2, 15] }, stat: { AG: -1 } },
      { id: 'flak', name: 'Flak Jacket', ac: 10, w: 15, st: 6, dt: { N: [1, 15], F: [1, 10], E: [1, 10] } },
      { id: 'usexp', name: 'US Experimental Vest', ac: 12, w: 20, st: 7, dt: { N: [2, 20], F: [0, 10], E: [1, 15] } },
      { id: 'axis', name: 'Axis Body Armor', ac: 15, w: 30, st: 8, dt: { N: [3, 25], F: [1, 17], E: [1, 25] } }
    ],
    helmet: [
      { id: 'brodie', name: 'Brodie “Turtle” Helmet MKIII', ac: 5, w: 2 },
      { id: 'hsat', name: 'Helmet Steel Airborne Troop (HSAT)', ac: 6, w: 2 },
      { id: 'stahlhelm', name: 'Stahlhelm', ac: 6, w: 2 },
      { id: 'visor', name: 'Visor helmet', ac: 4, stat: { PE: -1 } },
      { id: 'lwr', name: 'Lightweight Respirator (LWR)', w: 3, gasMask: true, note: 'Makes most of the battle gases harmless (Gas Resistance 100%)' },
      { id: 'beret', name: 'Beret', w: 1, note: 'Authority over lesser berets' }
    ],
    // worn over the uniform or the armour
    over: [
      { id: 'denison', name: 'Denison Smock', w: 2, skill: { sn: 5 } },
      { id: 'baumkleid', name: 'Baumkleid', w: 2, skill: { sn: 15 } },
      { id: 'snowsuit', name: 'Snow Camouflage Suit', w: 1, note: '+15% Sneak in snow' },
      { id: 'jerkin', name: 'Battle Jerkin', ac: 1, w: 3 }
    ],
    other: [
      { id: 'no5', name: 'British No. 5 Uniform', ac: 3, w: 5 },
      { id: 'raf', name: 'RAF Flight Jacket', ac: 8, w: 5, dt: { N: [0, 10] } },
      { id: 'greatcoat', name: 'Nazi Officers Great Coat', ac: 2, w: 5, skill: { inf: 5 } }
    ]
  };
  const GEAR_BY = Object.fromEntries(Object.values(GEAR).flat().map(g => [g.id, g]));

  // skill books from the rulebook's Skillbooks chapter (the occult tomes are left out: their powers are unique).
  // skill/sec = bonus; adv = the advanced level of a two-level book; ling = teaches one language to level 1 or 2
  const BOOKS = [
    { id: 'abc', name: 'ABC-Book', kind: 'Linguistic', ling: true, skill: {} },
    { id: 'bible', name: 'Bible – Old Testament', kind: 'Linguistic', ling: true, skill: {} },
    { id: 'hippocratic', name: 'The Hippocratic Oath – A Guide', kind: 'Multi-use', skill: { doc: 5 }, adv: { doc: 20 }, read: '10 h' },
    { id: 'tech101', name: 'The Technology 101', kind: 'Multi-use', skill: { stc: 5 }, adv: { stc: 20 }, read: '10 h' },
    { id: 'encyclopedia', name: 'Encyclopedia of Science', kind: 'Multi-use', skill: { sc: 5 }, adv: { sc: 20 }, read: '10 h' },
    { id: 'feudal', name: 'The Feudal History of the Country', kind: 'Multi-use', skill: { inf: 10 }, read: '10 h' },
    { id: 'commando', name: 'Commando Handbook', kind: 'Multi-use', skill: { un: 10, me: 10 }, read: '5 h' },
    { id: 'pilotguide', name: 'Pilot’s Pocket Guide', kind: 'Multi-use', skill: { pp: 10 }, read: '10 h' },
    { id: 'driverguide', name: 'Driver’s Pocket Guide', kind: 'Multi-use', skill: { pc: 10 }, read: '10 h' },
    { id: 'opus', name: 'Opus of Will & Power', kind: 'Multi-use', skill: { wp: 10 }, sec: { psy: 10 }, read: '10 h' },
    { id: 'disarming', name: 'Disarming Explosives', kind: 'Disposable', skill: { ex: 5, tr: 5 }, read: '1 h' },
    { id: 'artillery', name: 'Field Artillery Combat Regulations', kind: 'Disposable', skill: { art: 10 }, read: '1 h' },
    { id: 'vehiclerep', name: 'Handbook of General Vehicle Repairs', kind: 'Disposable', skill: { rep: 5, me: 5 }, read: '1 h' },
    { id: 'terror', name: 'Terrorstreitkräfte – Terror Guide', kind: 'Disposable', skill: { sk: 10, inf: 10 }, read: '1 h', note: 'Only if the Willpower roll succeeds.' },
    { id: 'seduction', name: 'Gentlemen and Art of Seduction', kind: 'Disposable', skill: { ba: 5 } },
    { id: 'speeches', name: 'Vital Speeches of the Day', kind: 'Disposable', skill: { sp: 5 } },
    { id: 'scout', name: 'Scout’s Handbook', kind: 'Disposable', skill: { od: 5 } },
    { id: 'paramedic', name: 'A Frontline Paramedic’s Guide', kind: 'Disposable', skill: { fa: 5 } },
    { id: 'ammo', name: 'Ability & Ammo -Magazine', kind: 'Disposable', skill: { sg: 5 } },
    { id: 'dance', name: 'Let’s Dance -Magazine', kind: 'Disposable', skill: { un: 5, me: 5 } },
    { id: 'barbeque', name: 'Big Boys Barbeque -Magazine', kind: 'Disposable', skill: { bg: 5 } },
    { id: 'blast', name: 'Having a Blast -Magazine', kind: 'Disposable', skill: { th: 5 } }
  ];
  const BOOK_BY = Object.fromEntries(BOOKS.map(b => [b.id, b]));
  // Comprehension: +3% to every skill a read book raises (not to Psychic Resistance, which is no skill)
  const bookPlus = () => (st.perks.some(e => PERK[e.id] && PERK[e.id].name === 'Comprehension') ? 3 : 0);

  // weapons from the rulebook's Instruments of Death chapter
  // [name, min ST, damage, range, caliber, AP single, AP targeted, AP burst, note]   ('–' = N/A)
  const WEAPON_GROUPS = [
    ['Pistols', [
      ['Browning Hi-Power / FN GP35', 3, '+7', '19', '9mm', 5, 6, '–', '11-round clip'],
      ['Beretta Model 1935', 2, '+5', '17', '7.65mm', 4, 5, '–', '8-round clip'],
      ['Enfield No. 2', 3, '+8', '14', '.38 S/W', 5, 6, '–', '6-round cylinder'],
      ['Welrod', 3, '+6', '20', '9mm', 4, 5, '–', 'Integrated silencer, 6-round clip'],
      ['Luger P08', 2, '+7', '17', '9mm', 4, 5, '–', '8-round magazine']]],
    ['SMGs', [
      ['Lanchester', 3, '+7', '30', '9mm', 4, 5, 5, '32-round magazine, 4-round burst'],
      ['STEN', 3, '+8', '40', '9mm', 4, 5, 5, '32-round magazine, 8-round burst'],
      ['Sterling SMG (L2A1)', 3, '+7', '50', '9mm', 3, 4, 6, '36-round magazine, 6-round burst'],
      ['BSA Welgun', 4, '+9', '40', '9mm', 3, 4, 6, '30-round magazine, 6-round burst'],
      ['MP-40', 4, '+8', '40', '9mm', 3, 4, 5, '32-round magazine, 4-round burst'],
      ['M3 SMG “Grease Gun”', 4, '+10', '45', '.45', 4, 5, 5, '30-round magazine, up to 10-round burst']]],
    ['Rifles', [
      ['De Lisle Carbine', 4, '+8', '50', '.45', 5, 6, '–', 'Silenced, 7-round clip'],
      ['Lee Enfield No.1 Mk.III', 4, '+10', '70', '7.62mm', 5, 6, '–', '10-round magazine'],
      ['M1 Garand', 4, '+9', '60', '7.62mm', 5, 6, '–', '8-round clip'],
      ['M1903 Springfield', 3, '+9', '60', '7.62mm', 6, 7, '–', '5-round clip']]],
    ['Assault rifles', [
      ['Heckler & Koch HK G3', 5, '+11', '75', '7.62mm', 5, 6, 7, '20-round magazine, 10-round burst'],
      ['Browning Automatic Rifle', 5, '+10', '45', '.308', 6, 7, 7, '20-round clip, 10-round burst'],
      ['Sturmgewehr 44', 4, '+10', '60', '7.92mm', 5, 6, 6, '30-round magazine, 10-round burst'],
      ['FG 42', 4, '+13', '80', '7.92mm', 6, 7, 7, '20-round magazine, 10-round burst'],
      ['M2 Carbine', 3, '+8', '50', '7.65mm', 4, 5, 5, '30-round magazine, 8-round burst']]],
    ['Sniper rifles', [
      ['Lee Enfield No.4 Mk.I', 4, '+10', '90', '7.62mm', 5, 6, '–', '10-round magazine, No. 32 telescope'],
      ['Karabiner 98k', 4, '+9', '100', '.308', 5, 6, '–', '5-round clip, 6× telescope'],
      ['Mosin–Nagant M1891', 5, '+11', '120', '7.62mm', 6, 7, '–', 'Internal magazine'],
      ['M1903A4 Springfield', 5, '+12', '130', '7.62mm', 7, 8, '–', '5-round internal box, 2.2× telescope']]],
    ['Shotguns', [
      ['Winchester 12-Gauge Shotgun', 4, '+12', '18', '12-gauge', 5, 6, '–', 'Single or double shot, 2 rounds'],
      ['Beretta 470 Silverhawk', 4, '+12', '15', '12-gauge', 5, 6, '–', 'Single or double shot, 2 rounds'],
      ['Winchester Model 1897 (Trench Gun)', 4, '+12', '15', '12-gauge', 4, 5, '–', '6 rounds'],
      ['M30 Luftwaffe Drilling', 4, '+10 / +12', '15 / 40', '12-gauge / 7.65mm', 4, 5, '–', 'Shotgun / rifle barrels']]],
    ['Close combat', [
      ['Brass Knuckles', 1, '(1d10)+MD', '1', '', 3, 4, '–'],
      ['Spiked Knuckles', 1, '(1d10+4)+MD', '1', '', 3, 4, '–', 'Can shatter gas masks'],
      ['Axe', 3, '(1d8)+MD', '1', '', 3, 4, '–', 'Can pierce armor'],
      ['Field Spade', 4, '(1d10)+MD', '1', '', 3, 4, '–'],
      ['Commando Knife', 2, '(1d12+3)+MD', '1', '', 3, 4, '–', 'Silent Kill (4d12)+MD'],
      ['Chainsaw', 5, '(3d10+20)+MD', '1', '', 5, '–', '–', 'Noisy'],
      ['Bayonet', 2, '(1d10+2)+MD', '1 (2 on rifle)', '', 3, 4, '–'],
      ['Piano String', 1, '1d4+MD', '1', '', 3, 4, '–', 'Silent Kill (4d10)+MD'],
      ['Hammer', 2, '1d10+MD', '1', '', 3, 4, '–'],
      ['Shiv', 1, '1d4', '1', '', 3, 4, '–', 'Silent Kill 2d10'],
      ['Gun Stock', 4, '(1d8)+MD', '1', '', 4, 5, '–'],
      ['Truncheon', 3, '(1d6)+MD', '1', '', 3, 4, '–', 'Silent Kill: unconscious 1d10 rounds'],
      ['Smatchet', 3, '(1d12+4)+MD', '1', '', 3, 4, '–'],
      ['McLaglen-Peskett CCW', 3, '(Varies)+MD', '1', '', 3, 4, '–', 'Truncheon, piano string and shiv in one']]],
    ['Anti-vehicle', [
      ['Boys 0.55in', 7, '+18', '90', '14mm', 6, 7, '–', 'Min ST 5 with tripod, 5-round magazine'],
      ['PTRS-41', 8, '+20', '110', '14.5x117 mm AP', 7, 8, '–', 'Min ST 6 with tripod, 5-round magazine'],
      ['M1 (Bazooka) Rocket Launcher', 7, '5d8+40', '50', 'Rocket', 6, '–', '–'],
      ['PIAT', 7, '5d10+40', '80', 'Rocket', 8, '–', '–'],
      ['Northover Projector', 6, '2d12+22', '80', 'Grenade', 8, '–', '–', 'Two-person crew, incendiary grenades'],
      ['Lifebuoy (flamethrower)', 6, '4d8+Fire', '30', 'Fire', 6, '–', '–', 'Fuel tank = 10 attacks'],
      ['Panzerfaust', 4, '6d8+12', '60', 'Rocket', 5, '–', '–', 'Disposable'],
      ['Panzerschreck', 6, '4d20+30', '100', '88 mm', 6, '–', '–']]],
    ['Machine guns', [
      ['Bren', 6, '+11', '70', '7.62mm', '–', '–', 7, 'Min ST 4 with tripod, 32-round magazine, 8-round burst'],
      ['Lewis Gun', 6, '+10', '30 (70 tripod)', '.308', '–', '–', 6, '50-round pan, 10-round burst'],
      ['Browning M2', 7, '+8', '70 (tripod)', '12.7x99mm', '–', '–', 7, '50-round belt, 10-round burst'],
      ['Vickers Medium Machine Gun', 7, '+18', '150', '.308', '–', '–', 8, 'Three-man crew, 50-round belt'],
      ['Besal LMG', 6, '+13', '80', '7.62mm', '–', '–', 7, 'Min ST 4 with tripod, two-man crew'],
      ['MG-34', 7, '+13', '110', '7.92mm', '–', '–', 6, '50-round belt, 10-round burst'],
      ['MG-42', 6, '+15', '120', '7.62mm', '–', '–', 6, '12-round burst'],
      ['M1941 Johnson MG', 5, '+13', '90', '7.62mm', 5, 6, 6, '20-round magazine, 10-round burst']]],
    ['Throwing', [
      ['Throwing Knife', 2, '1d6+MD', 'ST × 2', '', 4, 5, '–', 'Silent Kill 3d6+MD'],
      ['Throwing Axe', 3, '(1d8)+MD', 'ST × 2', '', 4, 5, '–', 'Can pierce armor'],
      ['Rock', 1, '1d4+MD', 'ST × 2', '', 4, 5, '–'],
      ['No. 82 Grenade “Gammon Bomb”', 3, '1d12+22', '15', 'Explosive', 5, '–', '–', '+1d6 concussion (2 hex)'],
      ['No. 69 Grenade', 3, '1d20+22', '15', 'Explosive', 5, '–', '–', '+1d6 concussion (1 hex), explodes on impact'],
      ['Mills Grenade', 5, '1d20+30', '18', 'Explosive', 5, '–', '–', '+2d6 shrapnel (10 hex)'],
      ['Stielhandgranate 24', 3, '1d20+20', '25', 'Explosive', 5, '–', '–', '+1d6 shrapnel (2 hex)'],
      ['Stielhandgranate 43', 3, '1d20+20', '25', 'Explosive', 5, '–', '–', '+1d6 shrapnel (3 hex)'],
      ['Molotov Cocktail', 3, '1d12+8', '12', 'Fire', 5, '–', '–', '+fire damage (2 hex)'],
      ['Incendiary Grenade', 4, '1d12+22', '15', 'Fire/Frag', 5, '–', '–', '+1d6 shrapnel (1 hex), +1d6 concussion (2 hex), fire (3 hex)'],
      ['Smoke Grenade', 4, 'None', 'ST × 2', 'Smoke', 4, '–', '–', 'Blinds 1d10 rounds, 5 hex cloud'],
      ['Gas Grenade', 4, 'By gas type', '15', 'Gas', 5, '–', '–', '6 hex cloud'],
      ['No. 73 Anti-Tank Grenade', 6, '3d20+20', '10', 'Explosive', 7, '–', '–', 'Blast 3 hex'],
      ['Anti-Tank No. 74 “Sticky Bomb”', 5, '1d20+30', '15', 'Explosive', 6, '–', '–'],
      ['No. 68 AT Rifle Grenade', 6, '2d10+30', '60', 'Explosive', 7, '–', '–']]]
  ];
  const WEAPONS = WEAPON_GROUPS.flatMap(([, list]) => list.map(([name, st, dmg, rng, cal, s, t, b, note]) =>
    ({ id: slug(name), name, st, dmg, rng, cal, s, t, b, note })));
  const WEAPON_BY = Object.fromEntries(WEAPONS.map(w => [w.id, w]));
  // drugs from Healing & Drugs: tactical-situation effects; dur = how long the rulebook says it lasts
  // stat/skill/sec = modifiers, ndt = [DT, DR%] against Normal damage, text = the rulebook effect
  const DRUGS = [
    { id: 'scotch', name: 'Scotch Whisky (1 portion)', dur: '1 h', stat: { ST: 1, AG: -1, PE: -1 }, skill: { wp: 10 }, text: '+1 ST, +10% Willpower, −1 AG and PE for 1 hour.' },
    { id: 'thinner', name: 'Thinner', dur: '1 h', stat: { PE: -2, IN: -2 }, skill: { wp: 20 }, text: '+20% Willpower, −2 PE and −2 IN for 1 hour.' },
    { id: 'amph', name: 'Amphetamine', dur: '1d10', stat: { PE: 1, CH: 1 }, sec: { ap: 1 }, text: '+1 PE and CH for 1d10 rounds, +1 AP for 1d10 minutes. Afterwards −1 ST and −2 PE for 1 hour.' },
    { id: 'amph-after', name: 'Amphetamine – after effect', dur: '1 h', stat: { ST: -1, PE: -2 }, text: '−1 ST and −2 PE for 1 hour.' },
    { id: 'opium', name: 'Opium', dur: '1d10 min', stat: { IT: 2, IN: 2, PE: -2, ST: -2 }, text: '+2 IT and IN, −2 PE and ST for 1d10 minutes.' },
    { id: 'psilo', name: 'Psilocybin Mushroom', dur: '1d10 min', stat: { IT: 1, LK: 1 }, skill: { wp: 20 }, text: '+1 IT and LK, +20% Willpower for 1d10 minutes. Afterwards −1 EN, AG and IN.' },
    { id: 'psilo-after', name: 'Psilocybin – after effect', dur: '', stat: { EN: -1, AG: -1, IN: -1 }, text: '−1 EN, AG and IN.' },
    { id: 'caffeine', name: 'Caffeine Pills', dur: '1d10', stat: { PE: 1 }, text: '+1 PE for 1d10 rounds.' },
    { id: 'cigar', name: 'Cigar', dur: '', skill: { wp: 5 }, text: 'The best stress reliever: +5% Willpower.' },
    { id: 'tobacco', name: 'Tobacco', dur: '', skill: { wp: 5 }, text: '+5% Willpower. 5 cigarettes replace one meal per day.' },
    { id: 'dix', name: 'D-IX', dur: '1d10', stat: { PE: 1, AG: 1, ST: 1 }, sec: { ap: 1 }, ndt: [1, 20], text: '+1 PE, AG and ST for 1d10 rounds, +1 AP and Normal DT/DR 1/20 for 1d10 minutes. Afterwards −1 ST, −2 PE for 1 hour and −15 hit points.' },
    { id: 'dix-after', name: 'D-IX – after effect', dur: '1 h', stat: { ST: -1, PE: -2 }, text: '−1 ST and −2 PE for 1 hour. Lose 15 hit points.' },
    { id: 'morphine', name: 'Morphine Syrette', dur: '1d10', text: 'Stays combat ready and awake for 1d10 turns if not lethally injured.' }
  ];
  const DRUG_BY = Object.fromEntries(DRUGS.map(d => [d.id, d]));
  const GAS_DMG ='By gas type, read below';
  const IMMOBILIZED = 'Immobilized: all natural armor class is lost, and moving one hex costs 2 AP.';
  // Caliber Damage pages: [load, damage, AC mod, DR mod]
  const AMMO = {
    '9mm': [['9mm JHP', '1d6', '0', '−10'], ['9mm AP', '1d4', '−10', 'Ignores DT'], ['9mm Ball', '1d6', '0', '−10']],
    '7.65mm': [['7.65mm', '1d8', '0', '0']],
    '.38 S/W': [['.38 Caliber', '1d6', '0', '0']],
    '.45': [['.45', '1d6', '0', '−5']],
    '7.62mm': [['7.62mm', '1d10', '0', '0']],
    '.308': [['.308', '1d10', '−15', '−20']],
    '7.92mm': [['7.92mm', '1d12', '0', '0']],
    '12-gauge': [['12 gauge buckshot', '1d10', '0', '0'], ['12 gauge slugs', '1d8', '0', '0']],
    '14mm': [['14mm JHP', '1d12', '0', '−20'], ['14mm AP', '1d10', '−20', 'Ignores DT']],
    '14.5x117 mm AP': [['14.5x117mm AP', '2d8', '−20', 'Ignores DT']],
    '12.7x99mm': [['12.7x99mm AP', '1d12', '−10', 'Ignores DT']],
    // Gas Types (Throwing Weapons): [gas, damage field, '', '', '', effect shown in the note line]
    'gas-grenade': [
      ['Chlorine Gas', GAS_DMG, '', '', '', 'Chlorine: if inhaled, immobilized for 1d10 rounds, and 1d4 rounds after leaving the cloud. ' + IMMOBILIZED],
      ['Mustard Gas', GAS_DMG, '', '', '', 'Mustard: if inhaled, 1d10 damage per round spent in the cloud; the effects last 1d10 rounds after leaving it. 1d4 damage per round even with a gas mask (skin blisters).'],
      ['Sleeping Gas', GAS_DMG, '', '', '', 'Sleeping gas (inhaled): the victim sleeps for 5d10 rounds, cannot act, and their armor class is only what they are wearing.'],
      ['Bromine Gas', GAS_DMG, '', '', '', 'Bromine: if inhaled, 1d12 damage per round spent in the cloud; the effects last 2d6 rounds after leaving it. Immobilized for 1d10 rounds, and 1d4 rounds after leaving the cloud. 1d6 damage per round even with a gas mask (skin blisters). ' + IMMOBILIZED],
      ['Phosgene Gas', GAS_DMG, '', '', '', 'Phosgene: 1d20 damage per round. 4 rounds in the gas causes death within 1d10 hours. Considered an inhuman chemical weapon, only used by Nazi troops.']
    ],
    'lifebuoy-flamethrower': [['Flamer fire pack (10 shots)', '3d8+1d6', '0', '−10']],
  };
  AMMO['12-gauge / 7.65mm'] = [...AMMO['12-gauge'], ...AMMO['7.65mm']];
  // rockets, grenades and other weapons without a listed load: the caliber is the only choice and
  // the damage comes straight from the weapon's rulebook entry (splash damage included)
  const ammoFor = w => !w ? [] : AMMO[w.id] || AMMO[w.cal] ||
    (w.cal ? [[w.cal, w.dmg + (w.note && w.note[0] === '+' ? ' ' + w.note : '')]] : []);
  const ammoText = ([, d = '', ac, dr, x]) => [d, x, ac && ac !== '0' && `AC ${ac}`, dr && dr !== '0' && (dr === 'Ignores DT' ? dr : `DR ${dr}`)].filter(Boolean).join(' · ');

  const PERKS = P.map(([name, lvl, ranks, req, text, fx]) => ({ id: slug(name), name, lvl, ranks, req, text, fx }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const PERK = Object.fromEntries(PERKS.map(p => [p.id, p]));

  // languages of the game and what each level of skill means
  const LANGUAGES = ['German', 'English', 'Dutch', 'Spanish', 'French', 'Danish', 'Swedish', 'Finnish', 'Hungarian', 'Polish', 'Czech'];
  const LANG_LEVEL = [
    '',
    'Understands simple words; cannot read; cannot speak the language.',
    'Understands simple sentences; can read a little; speaks using simple words.',
    'Understands the content when spoken slowly; can read reasonably well; speaks in sentences with a heavy accent.',
    'Understands even complex sentences; can read; speaks fluently, though with an accent.',
    'Indistinguishable from a native speaker; can read and write fluently.'
  ];
  const LANG_ROWS = 6;
  const langRows = Array.from({ length: LANG_ROWS }, (_, i) => i + 1);
  // the Drug addictions lines: every drug with an addiction chance in the rulebook (after effects are not drugs of their own)
  const ADDICT = [1, 2, 3, 4, 5, 6].map(n => 'drug' + n);
  const ADDICTIVE = DRUGS.filter(d => !/-after$/.test(d.id)).map(d => [d.id, d.name.replace(/ \(.*\)$/, '')]);
  const addictions = () => new Set(ADDICT.map(k => st.f[k]).filter(Boolean)).size;
  // the level linguistic books have taught in a language (Comprehension: one level more)
  const bookLang = name => st.books.reduce((m, e) => (BOOK_BY[e.id].ling && e.lang === name ? Math.max(m, e.lvl + (bookPlus() ? 1 : 0)) : m), 0);
  // a row's level: the one chosen by hand (kept in st.pips) or what the books have taught, whichever is higher
  const langLevel = i => Math.max(st.pips['lang' + i] || 0, st.f['lang' + i] ? bookLang(st.f['lang' + i]) : 0);
  const setLang = (i, name) => { st.f['lang' + i] = name; $(`[data-k="lang${i}"]`).value = name; };
  // a language read from a book takes the first empty row; without its book it leaves again unless a level is chosen by hand
  function placeLangs() {
    st.books.forEach(e => {
      if (!BOOK_BY[e.id].ling || !e.lang || langRows.some(i => st.f['lang' + i] === e.lang)) return;
      const free = langRows.find(i => !st.f['lang' + i]);
      if (free) setLang(free, e.lang);
    });
  }
  function dropLang(name) {
    if (!name || bookLang(name)) return;
    const i = langRows.find(n => st.f['lang' + n] === name);
    if (i && !st.pips['lang' + i]) setLang(i, '');
  }

  /* ---------- state ---------- */
  const DEFAULT = () => ({ f: { level: 1, rank: 'Recruit', mental: 0, trait: '' }, pips: {}, tags: [], perks: [], earned: [], books: [], inj: [], xsp: 0, time: 'day', photo: '' });
  let st = DEFAULT();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.f) st = Object.assign(DEFAULT(), s); } catch (e) { /* ignore */ }
  // the portrait is kept in the sheet itself as a small JPEG, so Save file takes it along; nothing is loaded from elsewhere
  const PHOTO_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;
  // older sheets kept the smocks, Baumkleid, snow suit and Battle Jerkin under Other: move them to Over the armor
  function upgrade(s) {
    if (!s.f.over && s.f.other && GEAR.over.some(g => g.id === s.f.other)) {
      s.f.over = s.f.other; s.f.other = '';
      if (s.pips) { s.pips.overC = s.pips.otherC || 0; s.pips.otherC = 0; }
    }
    if (!PHOTO_OK.test(s.photo)) s.photo = '';
    // addictions used to be written by hand: a known drug becomes its choice on the list, anything else stays as written
    ADDICT.forEach(k => {
      if (!s.f[k]) return;
      const v = String(s.f[k]).trim().toLowerCase();
      const d = ADDICTIVE.find(([id, name]) => id === v || (v.length > 3 && name.toLowerCase().includes(v)));
      s.f[k] = d ? d[0] : String(s.f[k]).trim();
    });
    // drop entries the sheet doesn't know: they would count but could not be seen or removed
    const known = (list, by) => (Array.isArray(list) ? list : []).filter((e, i, a) => e && by[e.id] && a.findIndex(x => x && x.id === e.id) === i);
    s.perks = known(s.perks, PERK).map(e => ({ ...e, rank: Math.max(1, Math.min(PERK[e.id].ranks, Math.round(e.rank) || 1)), at: Math.max(1, Math.round(e.at) || 1) }));
    s.xsp = Math.max(0, Math.round(s.xsp) || 0);
    s.earned = known(s.earned, EARNED_BY);
    // linguistic books can be there several times, once for each language
    s.books = (Array.isArray(s.books) ? s.books : []).filter((e, i, a) => e && BOOK_BY[e.id] && a.findIndex(x => x && x.id === e.id && (x.lang || '') === (e.lang || '')) === i)
      .map(e => (BOOK_BY[e.id].ling ? { id: e.id, lvl: e.lvl === 2 ? 2 : 1, lang: LANGUAGES.includes(e.lang) ? e.lang : '' } : e));
    return s;
  }
  upgrade(st);
  STATS.forEach(([k]) => { if (st.f['b_' + k] == null) st.f['b_' + k] = 5; });
  let saveT;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } }, 250); };
  const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const sgn = v => (v > 0 ? '+' : '') + v;

  /* ---------- build rows ---------- */
  const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = html; return e; };

  STATS.forEach(([k, name]) => {
    out('stats').append(el('tr', { 'data-stat': k },
      `<td>${name}</td><td class="cs-dim" data-o="mm"></td><td class="cs-dim">5</td>` +
      `<td><input type="number" min="1" max="10" data-k="b_${k}" aria-label="${name} base"></td>` +
      `<td><output data-o="mod"></output></td><td><output class="cs-total" data-o="tot"></output></td><td class="cs-ab">(${k})</td>`));
  });
  SECONDARY.forEach(([k, name, f, , manual]) => {
    out('secondary').append(el('tr', { 'data-sec': k },
      `<td>${name}${f ? ` <small>(${f})</small>` : ''}</td>` +
      `<td>${manual ? `<input type="number" data-k="sec_${k}" aria-label="${name} base">` : '<output data-o="base"></output>'}</td>` +
      `<td><output data-o="mod"></output></td><td><output class="cs-total" data-o="tot"></output></td>`));
  });
  SKILLS.forEach(([id, name, , f]) => {
    out('skills').append(el('tr', { 'data-skill': id },
      `<td><button type="button" class="tag" aria-label="Tag ${name}" aria-pressed="false"></button></td>` +
      `<td class="cs-sname">${name}</td><td><output data-o="base"></output></td>` +
      `<td><input type="number" min="0" data-k="p_${id}" aria-label="${name} skill points" placeholder="0"></td>` +
      `<td><output data-o="mod"></output></td><td><output class="cs-total" data-o="tot"></output></td><td class="cs-ab">${f}</td>`));
  });
  [['N', 'Normal'], ['F', 'Fire'], ['E', 'Explode']].forEach(([k, name]) => {
    out('dtdr').append(el('div', { class: 'cs-dtdr__row', 'data-dt': k },
      `<span>${name}</span>` +
      `<span class="cs-dtdr__pair"><output data-o="bdt"></output>/<output data-o="bdr"></output></span>` +
      `<span class="cs-dtdr__pair"><output data-o="mdt"></output>/<output data-o="mdr"></output></span>` +
      // Other: DT and DR typed in by hand, added on top of the armour, perks and drugs
      `<span class="cs-dtdr__pair"><input type="number" class="cs-dtdr__in" data-k="xdt_${k}" aria-label="Other ${name} DT" title="Other ${name} DT" placeholder="0">/` +
      `<input type="number" class="cs-dtdr__in" data-k="xdr_${k}" aria-label="Other ${name} DR %" title="Other ${name} DR %" placeholder="0%"></span>` +
      `<span class="cs-dtdr__pair"><output class="cs-total" data-o="tdt"></output>/<output class="cs-total" data-o="tdr"></output></span>`));
  });
  $('[data-k="rank"]').innerHTML = RANKS.map(([n]) => `<option value="${n}">${n}</option>`).join('');
  $('[data-k="mental"]').innerHTML = MENTAL.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
  $('[data-k="trait"]').innerHTML = TRAITS.map(t => `<option value="${t.id}" title="${t.text.replace(/"/g, '&quot;')}">${t.name}</option>`).join('');
  for (let i = 1; i <= 5; i++) {
    out('drugUse').append(el('div', { class: 'cs-drug', 'data-drug': i },
      `<select data-k="du${i}" aria-label="Drug in use ${i}"><option value="">—</option>${DRUGS.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}</select>` +
      `<input type="number" min="0" max="999" data-k="duR${i}" aria-label="Rounds left ${i}">` +
      `<span class="cs-drug__fx" data-o="fx"></span>`));
  }
  for (let i = 1; i <= LANG_ROWS; i++) {
    out('langs').append(el('div', { class: 'cs-lang', 'data-lang': i },
      `<select data-k="lang${i}" aria-label="Language ${i}"><option value=""></option>${LANGUAGES.map(n => `<option>${n}</option>`).join('')}</select>` +
      `<label class="cs-lang__lvl">Level<select data-lang-level aria-label="Language ${i} level"><option value="0"></option>${[1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('')}</select></label>` +
      `<span class="cs-lang__fx" data-o="fx"></span>`));
  }
  $$('[data-weapon]').forEach(s => {
    s.innerHTML = '<option value="">—</option>' + WEAPON_GROUPS.map(([g, list]) =>
      `<optgroup label="${g}">${list.map(([n]) => `<option value="${slug(n)}">${n}</option>`).join('')}</optgroup>`).join('');
  });
  // the Ammo list offers the loads that fit the weapon's caliber
  function drawAmmo(h) {
    const loads = ammoFor(WEAPON_BY[st.f[h + 'W']]);
    $(`[data-ammo="${h}"]`).innerHTML = '<option value="">—</option>' + loads.map(([n]) => `<option>${n}</option>`).join('');
  }
  function pickAmmo(h) {
    const a = ammoFor(WEAPON_BY[st.f[h + 'W']]).find(([n]) => n === st.f[h + 'A']);
    st.f[h + 'AD'] = a ? ammoText(a) : '';
    $(`[data-k="${h}AD"]`).value = st.f[h + 'AD'];
  }
  function pickWeapon(h) {
    const w = WEAPON_BY[st.f[h + 'W']];
    const v = { R: w ? w.rng : '', D: w ? w.dmg : '', S: w ? w.s : '', T: w ? w.t : '', B: w ? w.b : '' };
    Object.entries(v).forEach(([k, x]) => { st.f[h + k] = x; $(`[data-k="${h}${k}"]`).value = x; });
    st.f[h + 'Dauto'] = v.D;   // calc() puts the Melee Damage in place of MD
    drawAmmo(h);
    const loads = ammoFor(w);
    st.f[h + 'A'] = loads.length ? loads[0][0] : '';
    $(`[data-k="${h}A"]`).value = st.f[h + 'A'];
    pickAmmo(h);
  }
  $$('[data-gear]').forEach(s => {
    s.innerHTML = '<option value="">—</option>' + GEAR[s.dataset.gear].map(g =>
      `<option value="${g.id}">${g.name}${g.ac ? ` · AC ${g.ac}` : ''}</option>`).join('');
  });

  // pips
  function drawPips(box, n) {
    const key = box.dataset.pips;
    if (box.childElementCount !== n) {
      box.innerHTML = '';
      for (let i = 0; i < n; i++) box.append(el('button', { type: 'button', class: 'pip', 'aria-label': `${i + 1}` }));
    }
    const on = Math.min(st.pips[key] || 0, n);
    [...box.children].forEach((p, i) => { p.classList.toggle('is-on', i < on); p.setAttribute('aria-pressed', i < on); });
  }
  // mental points: filled circles are the points left (Intuition + bonuses); click one to spend or restore
  let mpMax = 0;
  function drawMp(mp) {
    // the sheet has 10 circles; only Fortress of Serenity can take mental points past 10 (Intuition 9 or 10)
    mpMax = mp;
    const box = $('[data-pips="mpUsed"]'), n = Math.max(10, mp);
    if (box.childElementCount !== n) {
      box.innerHTML = '';
      for (let i = 0; i < n; i++) box.append(el('button', { type: 'button', class: 'pip', 'aria-label': `${i + 1}` }));
    }
    const left = Math.max(0, mp - Math.min(st.pips.mpUsed || 0, mp));
    [...box.children].forEach((p, i) => { p.classList.toggle('is-on', i < left); p.classList.toggle('is-spent', i >= left && i < mp); p.disabled = i >= mp; p.setAttribute('aria-pressed', i < left); });
    alignMp();
  }
  // start the circles exactly where the Base column's values start
  function alignMp() {   // mental points and mental health circles start under the Base column
    const ref = $('[data-sec="ap"] [data-o="base"]'); if (!ref) return;
    $$('.pips--mp').forEach(box => {
      box.style.marginLeft = '0px';
      const d = ref.getBoundingClientRect().left - box.getBoundingClientRect().left;
      box.style.marginLeft = Math.max(0, Math.round(d)) + 'px';
    });
  }
  window.addEventListener('resize', alignMp);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignMp);
  root.addEventListener('click', e => {
    const p = e.target.closest('.pip');
    if (!p) return;
    if (p.parentElement.dataset.pips === 'mpUsed') {
      const i = [...p.parentElement.children].indexOf(p) + 1, left = mpMax - Math.min(st.pips.mpUsed || 0, mpMax);
      st.pips.mpUsed = mpMax - (left === i ? i - 1 : i);
      save(); calc(); return;
    }
    const box = p.parentElement, key = box.dataset.pips, i = [...box.children].indexOf(p) + 1;
    st.pips[key] = (st.pips[key] || 0) === i ? i - 1 : i;
    // Mental health circles and the Mental injuries list are the same mental damage level
    if (key === 'mh') { st.f.mental = String(st.pips.mh); $('[data-k="mental"]').value = st.f.mental; }
    save(); calc();
  });

  /* ---------- the calculation ---------- */
  function collect(level) {
    const M = {
      stats: {}, skills: {}, secs: {}, acs: [], dts: [], hps: [], sps: [], spls: [], mps: [],
      flag: { tags: 3, perkEvery: 0 },
      push(bucket, key, v, src) { (bucket[key] = bucket[key] || []).push([v, src]); },
      stat(k, v, s) { this.push(this.stats, k, v, s); },
      skill(k, v, s) { this.push(this.skills, k, v, s); },
      sec(k, v, s) { this.push(this.secs, k, v, s); },
      ac(v, s) { this.acs.push([v, s]); }, dt(v, s) { this.dts.push([v, s]); }, hp(v, s) { this.hps.push([v, s]); },
      sp(v, s) { this.sps.push([v, s]); }, spLvl(v, s) { this.spls.push([v, s]); }, mp(v, s) { this.mps.push([v, s]); }
    };
    const t = TRAIT[st.f.trait];
    if (t && t.fx) t.fx(M, t.name, st);
    st.perks.forEach(e => { const p = PERK[e.id]; if (p && p.fx) p.fx(M, e.rank, e, p.name + (p.ranks > 1 ? ` ${e.rank}` : ''), level); });
    // equipment: AC, DT/DR, stat and skill effects
    M.gear = [];
    M.gearDt = { N: [0, 0], F: [0, 0], E: [0, 0] };
    ['armor', 'helmet', 'other', 'over'].forEach(slot => {
      const g = GEAR_BY[st.f[slot]]; if (!g) return;
      M.gear.push(g);
      if (g.ac) M.ac(g.ac, g.name);
      if (g.gasMask) M.flag.gasMask = g.name;
      if (g.dt) Object.entries(g.dt).forEach(([k, [t, r]]) => { M.gearDt[k][0] += t; M.gearDt[k][1] += r; });
      if (g.stat) Object.entries(g.stat).forEach(([k, v]) => M.stat(k, v, g.name));
      if (g.skill) Object.entries(g.skill).forEach(([k, v]) => M.skill(k, v, g.name));
    });
    // skill books that have been read
    st.books.forEach(e => {
      const b = BOOK_BY[e.id]; if (!b) return;
      const n = b.name + (b.adv ? (e.lvl === 2 ? ' (advanced)' : ' (basic)') : '');
      const plus = bookPlus();
      Object.entries(e.lvl === 2 && b.adv ? b.adv : b.skill).forEach(([k, v]) => {
        M.skill(k, v, n);
        if (plus) M.skill(k, plus, `Comprehension: ${b.name}`);
      });
      if (b.sec) Object.entries(b.sec).forEach(([k, v]) => M.sec(k, v, n));
    });
    // karmic and honorary perks. Medals: overlapping benefits don't add up, the best one counts (penalties always apply)
    M.earnDt = { N: [], F: [], E: [] };
    const best = {};
    st.earned.forEach(e => {
      const p = EARNED_BY[e.id]; if (!p || (p.on && !e.on) || (p.need && addictions() < (p.need.addict || 0))) return;
      const give = (kind, k, v, put) => {
        if (!p.medal || v < 0) { put(v, p.name); return; }
        const b = best[kind + k];
        if (!b || v > b[0]) best[kind + k] = [v, p.name, put];
      };
      if (p.hp) M.hp(p.hp, p.name);
      if (p.ac) M.ac(p.ac, p.name);
      const skill = p.tiers ? Object.fromEntries(tierSkills(p, e.tier || 1).map(k => [k, 5])) : p.skill;
      Object.entries(p.stat || {}).forEach(([k, v]) => give('stat', k, v, (x, n) => M.stat(k, x, n)));
      Object.entries(skill || {}).forEach(([k, v]) => give('skill', k, v, (x, n) => M.skill(k, x, n)));
      Object.entries(p.sec || {}).forEach(([k, v]) => give('sec', k, v, (x, n) => M.sec(k, x, n)));
      Object.entries(p.dt || {}).forEach(([k, [t, r]]) => M.earnDt[k].push([t, r, p.name]));   // only one medal has DT
    });
    Object.values(best).forEach(([v, n, put]) => put(v, n));
    // injuries
    st.inj.forEach(id => {
      const x = INJ_BY[id]; if (!x) return;
      if (x.stat) Object.entries(x.stat).forEach(([k, v]) => M.stat(k, v, x.name));
      if (x.blind) M.flag.blind = x.name;
    });
    // drugs under use: tactical-situation effects
    M.drugDt = [0, 0, []];
    for (let i = 1; i <= 5; i++) {
      const d = DRUG_BY[st.f['du' + i]]; if (!d) continue;
      if (d.stat) Object.entries(d.stat).forEach(([k, v]) => M.stat(k, v, d.name));
      if (d.skill) Object.entries(d.skill).forEach(([k, v]) => M.skill(k, v, d.name));
      if (d.sec) Object.entries(d.sec).forEach(([k, v]) => M.sec(k, v, d.name));
      if (d.ndt) { M.drugDt[0] += d.ndt[0]; M.drugDt[1] += d.ndt[1]; M.drugDt[2].push(`${d.name} ${d.ndt[0]}/${d.ndt[1]}%`); }
    }
    const m = MENTAL[st.f.mental] ? +st.f.mental : 0;
    for (let i = 1; i <= m; i++) Object.entries(MENTAL[i][1]).forEach(([k, v]) => {
      const src = 'Mental injury ' + i;
      if (k === 'hp') M.hp(v, src); else if (k === 'sp') M.skill('sp', v, src); else M.stat(k, v, src);
    });
    return M;
  }
  const sum = (list, S) => (list || []).reduce((a, [v]) => a + (typeof v === 'function' ? v(S) : v), 0);
  const tip = (list, S) => (list || []).map(([v, s]) => `${s} ${sgn(typeof v === 'function' ? v(S) : v)}`).join('\n');
  function setMod(o, v, title) { o.textContent = v ? sgn(v) : ''; o.classList.toggle('is-mod', !!v); if (title) o.title = title; else o.removeAttribute('title'); }

  // skill points bought into a skill: 1/2/3/4/5/6 points per % at ≤100/125/150/175/200/more; tags give 2% per point
  function buy(start, pts, tagged) {
    let v = start, left = pts;
    for (let guard = 0; guard < 2000; guard++) {
      const cost = v < 101 ? 1 : v < 126 ? 2 : v < 151 ? 3 : v < 176 ? 4 : v < 201 ? 5 : 6;
      if (left < cost) break;
      left -= cost; v += tagged ? 2 : 1;
    }
    return v - start;
  }

  let skillTot = {}, statTot = {}, spState = { total: 0, spent: 0 };
  function calc() {
    placeLangs();
    const L = Math.max(1, Math.round(num(st.f.level, 1)));
    const M = collect(L);
    const minStat = 1;

    // primary statistics
    const S = {};
    STATS.forEach(([k]) => {
      const row = $(`[data-stat="${k}"]`), b = Math.round(num(st.f['b_' + k], 5));
      let mod = sum(M.stats[k]), why = tip(M.stats[k]);
      // blindness reduces PE to 1, whatever else applies
      if (k === 'PE' && M.flag.blind) { mod = 1 - b; why = `${M.flag.blind}: PE reduced to 1`; }
      S[k] = Math.max(0, Math.min(10, b + mod));
      $('[data-o="mm"]', row).textContent = `${minStat}/10`;
      setMod($('[data-o="mod"]', row), mod, why);
      $('[data-o="tot"]', row).textContent = S[k];
      row.classList.toggle('is-bad', b < minStat || b > 10);
    });
    statTot = S;

    // secondary statistics
    const base = {
      ap: 5 + Math.floor(S.AG / 2), carry: 25 + (M.flag.smallFrame ? 15 : 25) * S.ST, melee: Math.max(1, S.ST - 5),
      poison: 5 * S.EN, rad: 2 * S.EN, elec: num(st.f.sec_elec), gas: num(st.f.sec_gas), psy: 2 * S.IT,
      seq: 2 * S.PE, hr: Math.floor(S.EN / 3), crit: S.LK
    };
    const T = {};
    SECONDARY.forEach(([k, , , unit, manual]) => {
      const row = $(`[data-sec="${k}"]`);
      let mod = sum(M.secs[k], S), why = tip(M.secs[k], S);
      // a worn gas mask makes the battle gases harmless: Gas Resistance is 100%
      if (k === 'gas' && M.flag.gasMask) { mod = 100 - base[k]; why = `${M.flag.gasMask}: 100% Gas Resistance`; }
      // a crippled leg halves the action points (rounded down); both legs halve them twice
      const legs = st.inj.filter(id => INJ_BY[id] && INJ_BY[id].legs);
      if (k === 'ap' && legs.length) {
        const whole = base[k] + mod, cut = Math.floor(whole / 2 ** legs.length);
        mod = cut - base[k];
        why = [why, ...legs.map(id => `${INJ_BY[id].name}: AP halved`)].filter(Boolean).join('\n');
      }
      T[k] = base[k] + mod;
      if (!manual) $('[data-o="base"]', row).textContent = base[k] + unit;
      setMod($('[data-o="mod"]', row), mod, why);
      $('[data-o="tot"]', row).textContent = T[k] + unit;
      if (k === 'carry') $('td:first-child small', row).textContent = M.flag.smallFrame ? '(25 lbs+15xST)' : '(25 lbs+25xST)';
    });
    out('carryNow').textContent = T.carry + ' lbs';
    out('hr2').textContent = T.hr;
    const mp = S.IT + sum(M.mps);
    drawMp(Math.max(0, mp));
    // mental health note: the symptom reached and the cumulative effects so far (page 35)
    const mh = MENTAL[st.f.mental] ? +st.f.mental : 0;
    let mhNote = '';
    if (mh) {
      const tot = {};
      for (let i = 1; i <= mh; i++) Object.entries(MENTAL[i][1]).forEach(([k, v]) => { tot[k] = (tot[k] || 0) + v; });
      const name = { sp: '% Speech', hp: ' HP' };
      const fx = Object.entries(tot).map(([k, v]) => `${sgn(v).replace('-', '−')}${name[k] || ' ' + k}`).join(', ');
      mhNote = `<b>Level ${mh}:</b> ${MENTAL_TEXT[mh]}` + (fx ? ` Cumulative effect: ${fx}.` : '') +
        (mh >= 10 ? '' : ' Mental points can remove mental damage.');
    }
    out('mhNote').innerHTML = out('injNote').innerHTML = mhNote;   // under the Mental health circles and under Mental injuries
    // languages: what the chosen level means; a language can be picked on one row only
    const spoken = langRows.map(i => st.f['lang' + i] || '');
    $$('.cs-lang').forEach((row, i) => {
      const lvl = Math.min(5, langLevel(i + 1));
      $('[data-o="fx"]', row).innerHTML = lvl ? `<b>Level ${lvl}:</b> ${LANG_LEVEL[lvl]}` : '';
      const pickLvl = $('[data-lang-level]', row), min = spoken[i] ? bookLang(spoken[i]) : 0;
      pickLvl.value = lvl;
      [...pickLvl.options].forEach(o => { o.disabled = +o.value < min; });   // never below what a book has taught
      [...$('select', row).options].forEach(o => { o.disabled = !!o.value && o.value !== spoken[i] && spoken.includes(o.value); });
    });
    // drug addictions: each drug on one line only
    const hooked = ADDICT.map(k => st.f[k] || '');
    ADDICT.forEach((k, i) => [...$(`[data-k="${k}"]`).options].forEach(o => { o.disabled = !!o.value && o.value !== hooked[i] && hooked.includes(o.value); }));
    // injuries: picker offers what is not chosen yet; chosen ones are listed with their effect
    injPick.innerHTML = '<option value="">— add an injury —</option>' +
      INJURIES.filter(x => !st.inj.includes(x.id)).map(x => `<option value="${x.id}">${x.name}</option>`).join('');
    out('inj').innerHTML = st.inj.filter(id => INJ_BY[id]).map(id => { const x = INJ_BY[id];
      return `<li data-id="${id}"><span><b>${x.name}</b><small>${x.text}</small></span>` +
        `<button type="button" class="cs-inj__x" aria-label="Remove ${x.name}">×</button></li>`; }).join('');

    // condition
    const hpLvl = 3 + Math.floor(S.EN / 2);
    const hpMax = 15 + S.ST + 2 * S.EN + (L - 1) * hpLvl + sum(M.hps);
    out('hpMax').textContent = hpMax;
    out('hpMax').title = `15 + ST ${S.ST} + 2×EN ${2 * S.EN} + ${L - 1} levels × ${hpLvl}` + (M.hps.length ? '\n' + tip(M.hps) : '');
    out('hpLvl').textContent = hpLvl;
    $('[data-k="hpNow"]').placeholder = hpMax;

    // armor
    const acBase = M.flag.kamikaze ? 0 : S.AG, acBonus = sum(M.acs) + num(st.f.acArmor);
    out('acBase').textContent = acBase;
    out('acBase').title = M.flag.kamikaze ? 'Kamikaze: no natural Armor Class' : '';
    out('acBonus').textContent = sgn(acBonus);
    out('acBonus').title = tip(M.acs);
    out('acTotal').textContent = acBase + acBonus;
    const dtMod = sum(M.dts);
    $$('[data-dt]').forEach(row => {
      const k = row.dataset.dt, [dt, dr] = M.gearDt[k];
      // drugs (D-IX) only protect against Normal damage
      let [xdt, xdr, xsrc] = k === 'N' ? M.drugDt : [0, 0, []];
      M.earnDt[k].forEach(([t, r, n]) => { xdt += t; xdr += r; xsrc = [...xsrc, `${n} ${t}/${r}%`]; });
      $('[data-o="bdt"]', row).textContent = dt;
      $('[data-o="bdr"]', row).textContent = dr + '%';
      setMod($('[data-o="mdt"]', row), dtMod + xdt, [tip(M.dts), ...xsrc].filter(Boolean).join('\n'));
      const mdr = $('[data-o="mdr"]', row);
      mdr.textContent = xdr ? sgn(xdr) + '%' : ''; mdr.classList.toggle('is-mod', !!xdr);
      const odt = Math.round(num(st.f['xdt_' + k])), odr = Math.round(num(st.f['xdr_' + k]));
      $('[data-o="tdt"]', row).textContent = dt + dtMod + xdt + odt;
      $('[data-o="tdr"]', row).textContent = dr + xdr + odr + '%';
    });
    // drug rows: effect text and the rulebook duration as a hint in the rounds box
    $$('[data-drug]').forEach(row => {
      const i = row.dataset.drug, d = DRUG_BY[st.f['du' + i]];
      $('[data-o="fx"]', row).textContent = d ? d.text : '';
      $(`[data-k="duR${i}"]`, row).placeholder = d ? d.dur : '';
    });
    // equipment notes: strength requirement, specials, total weight
    const notes = [];
    M.gear.forEach(g => {
      if (g.st && S.ST < g.st) notes.push(`<b class="is-warn">⚠ ${g.name} needs ST ${g.st}</b>`);
      if (g.note) notes.push(`${g.name}: ${g.note}`);
    });
    const w = M.gear.reduce((a, g) => a + (g.w || 0), 0);
    if (w) notes.push(`Equipment weight ${w} lbs`);
    out('gearNote').innerHTML = notes.join(' · ');
    // weapon notes: strength requirement and the rulebook's remarks
    ['l', 'r'].forEach(h => {
      const w = WEAPON_BY[st.f[h + 'W']], n = [];
      if (w && /MD/.test(w.dmg)) {
        // melee, unarmed and thrown weapons: MD on the damage line is the Melee Damage from the secondary statistics;
        // kept up to date while the line is untouched, a hand-written damage is left alone
        const md = w.dmg.replace(/MD/g, T.melee), D = st.f[h + 'D'];
        if (D !== md && (D === st.f[h + 'Dauto'] || D === w.dmg || D == null)) { st.f[h + 'D'] = md; $(`[data-k="${h}D"]`).value = md; save(); }
        st.f[h + 'Dauto'] = md;
      }
      if (w) {
        n.push(S.ST < w.st ? `<b class="is-warn">⚠ Needs ST ${w.st}</b>` : `Min ST ${w.st}`);
        if (w.note) n.push(w.note.replace(/MD/g, T.melee));
        const load = ammoFor(w).find(([x]) => x === st.f[h + 'A']);
        if (load && load[5]) n.push(load[5]);   // e.g. the chosen gas and what it does
      }
      const hurt = st.inj.map(id => INJ_BY[id]).find(x => x && x.hand === h);
      if (hurt) n.unshift(`<b class="is-warn">⚠ ${hurt.name}: this hand can't hold anything</b>`);
      out(h + 'Note').innerHTML = n.join(' · ');
      ['D', 'AD', 'R'].forEach(k => { const i = $(`[data-k="${h}${k}"]`); i.title = i.value; });
    });

    // tags
    const tagMax = M.flag.tags;
    // Ham Fisted gives a free Unarmed tag on top of the normal ones
    const myTags = st.tags.filter(id => SKILL[id] && !(M.flag.hamFisted && id === 'un')).slice(0, tagMax);
    const tagged = id => myTags.includes(id) || (!!M.flag.hamFisted && id === 'un');
    setTally('tagLeft', tagMax - myTags.length);
    out('tagMax').textContent = tagMax + (M.flag.hamFisted ? ' + Unarmed' : '');

    // skills
    let spent = 0; const K = {};
    SKILLS.forEach(([id, , f]) => {
      const row = $(`[data-skill="${id}"]`), tg = tagged(id), btn = $('.tag', row);
      const b = f(S) + (tg ? 20 : 0), mod = sum(M.skills[id], S), pts = Math.max(0, Math.round(num(st.f['p_' + id])));
      spent += pts;
      const gain = buy(b + mod, pts, tg);
      K[id] = Math.max(0, b + mod + gain);
      $('[data-o="base"]', row).textContent = b + '%';
      $('[data-o="base"]', row).title = tg ? 'Includes +20% for a tag skill' : '';
      const o = $('[data-o="mod"]', row);
      setMod(o, mod + gain, [tip(M.skills[id], S), gain ? `${pts} skill points +${gain}` : ''].filter(Boolean).join('\n'));
      if (mod + gain) o.textContent = sgn(mod + gain) + '%';
      $('[data-o="tot"]', row).textContent = K[id] + '%';
      btn.classList.toggle('is-on', tg);
      btn.classList.toggle('is-free', !!M.flag.hamFisted && id === 'un');
      btn.setAttribute('aria-pressed', tg);
      btn.disabled = (M.flag.hamFisted && id === 'un') || (!tg && myTags.length >= tagMax);
      btn.title = M.flag.hamFisted && id === 'un' ? 'Free tag from Ham Fisted' : tg ? 'Tagged: +20%, 2% per point' : 'Tag this skill';
    });
    skillTot = K;
    const spLvl = 5 + 2 * S.IN + sum(M.spls);
    out('spLvl').textContent = spLvl;
    out('spLvl').title = ['5 + 2×IN', tip(M.spls)].filter(Boolean).join('\n');
    const spTotal = L * spLvl + sum(M.sps) + st.xsp;
    out('xspSum').hidden = !st.xsp;
    out('xspSum').innerHTML = st.xsp ? `+${st.xsp} added<button type="button" class="perk__x" data-xsp-x aria-label="Remove the added skill points">×</button>` : '';
    out('spTotal').textContent = spTotal;
    spState = { total: spTotal, spent };
    setTally('spLeft', Math.max(0, spTotal - spent));

    // perks & level
    const every = 3 + M.flag.perkEvery;
    const perkUsed = st.perks.reduce((a, e) => a + e.rank, 0);
    const perkMax = Math.floor(L / every);
    out('perkEvery').textContent = every;
    setTally('perkLeft', perkMax - perkUsed);
    out('perkCount').textContent = `${perkUsed} / ${perkMax}`;
    out('nextXp').textContent = (L * (L + 1) / 2 * 1000).toLocaleString('en-GB');
    const rk = RANKS.find(r => r[0] === st.f.rank) || RANKS[0];
    out('xpMod').textContent = '×' + rk[1] + (M.flag.swift ? ` +${M.flag.swift}%` : '');
    // rank insignia (ranks.pdf; Trooper has none) and the XP multiplier in grey after the name
    const ins = out('rankIns'), file = rk[0] === 'Trooper' ? '' : slug(rk[0]);
    ins.hidden = !file;
    if (file) { ins.src = `assets/img/ranks/${file}.svg`; ins.alt = rk[0] + ' insignia'; }
    out('rankXp').textContent = '×' + rk[1];
    out('xpMod').title = M.flag.swift ? `Rank ×${rk[1]}, Swift Learner +${M.flag.swift}% to earned XP` : 'Rank XP modifier';

    // trait text
    const t = TRAIT[st.f.trait] || TRAITS[0];
    out('traitText').textContent = t.text;
    $('.console__night').hidden = st.f.trait !== 'nightperson';
    traitDrop.sync();
    $$('.seg').forEach(b => b.classList.toggle('is-on', b.dataset.time === st.time));

    drawPerks(L, M, S, K);
    drawEarned(S, K);
    drawBooks();
    $$('.pips[data-n]').forEach(b => drawPips(b, +b.dataset.n));
  }
  function setTally(k, v) { const o = out(k); o.textContent = v; o.classList.toggle('is-neg', v < 0); }

  /* ---------- perks UI ---------- */
  // number field with our own up/down buttons (the browser's spinners don't match the dark console)
  const stepper = (f, v, min, max, label) =>
    `<span class="perk__lvl"><input type="number" min="${min}" max="${max}" data-f="${f}" value="${v}" aria-label="${label}">` +
    `<button type="button" class="perk__step perk__step--up" data-for="${f}" data-step="1" aria-label="${label} up">▲</button>` +
    `<button type="button" class="perk__step perk__step--dn" data-for="${f}" data-step="-1" aria-label="${label} down">▼</button></span>`;
  const pick = $('[data-perk-pick]');
  const injPick = $('[data-inj-pick]');
  injPick.addEventListener('change', () => {
    if (injPick.value && !st.inj.includes(injPick.value)) st.inj.push(injPick.value);
    save(); calc();
  });
  out('inj').addEventListener('click', ev => {
    const x = ev.target.closest('.cs-inj__x'); if (!x) return;
    st.inj = st.inj.filter(id => id !== x.closest('li').dataset.id);
    save(); calc();
  });
  function drawPerks(L, M, S, K) {
    const have = Object.fromEntries(st.perks.map(e => [e.id, e]));
    const chosen = pick.value;
    pick.innerHTML = '<option value="">Choose a perk…</option>' + PERKS.map(p => {
      const e = have[p.id], full = e && e.rank >= p.ranks;
      // perks the soldier can't take yet (level, statistics, skills, karma) stay in the list but dimmed
      const miss = full ? '' : checkReq(p, { rank: e ? e.rank + 1 : 1, at: L }, L, M, S, K);
      return `<option value="${p.id}"${full ? ' disabled' : ''}${miss ? ` class="is-locked" title="${miss}"` : ''}>${p.name} · LVL ${p.lvl}${p.ranks > 1 ? ` · ${e ? e.rank : 0}/${p.ranks}` : ''}</option>`;
    }).join('');
    pick.value = chosen;
    if (pick.selectedIndex < 0 || pick.selectedOptions[0].disabled) pick.value = '';
    dimPick();
    const list = out('perks');
    list.innerHTML = '';
    st.perks.forEach(e => {
      const p = PERK[e.id]; if (!p) return;
      const warn = checkReq(p, e, L, M, S, K);
      const li = el('li', { class: 'perk', 'data-id': p.id },
        `<span class="perk__name">${p.name}<small>${p.text}</small>${warn ? `<span class="perk__warn">⚠ ${warn}</span>` : ''}</span>` +
        (p.ranks > 1 ? `<label>Rank${stepper('rank', e.rank, 1, p.ranks, 'Rank')}</label>` : '<span></span>') +
        `<label>Lvl${stepper('at', e.at, 1, 99, 'Level taken')}</label>` +
        `<button type="button" class="perk__x" data-f="x" aria-label="Remove ${p.name}">×</button>`);
      list.append(li);
    });
  }
  // the perk and trait lists are drawn as our own dropdowns: native menus (macOS) ignore option colours, so
  // dimmed perks would look the same as the ones the soldier can take. The hidden <select> still holds the value.
  // A dimmed option has class is-locked and its reason as title; a disabled one is already taken;
  // data-sep draws a short dashed line above it.
  function dropdown(sel, { label, placeholder = '', input = false, taken = 'taken' }) {
    const box = el('div', { class: 'pk' });
    const btn = el('button', { type: 'button', class: 'console__select pk__btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': label });
    const list = el('ul', { class: 'pk__list', role: 'listbox', tabindex: '-1', 'aria-label': label });
    list.hidden = true;
    box.append(btn, list);
    sel.after(box);
    sel.hidden = true;
    let active = -1, typed = '', typedT;
    const items = () => [...list.children];
    const usable = li => !li.classList.contains('is-full');
    const opts = () => [...sel.options].filter(o => !(placeholder && o.value === ''));
    function render() {
      list.innerHTML = '';
      opts().forEach(o => {
        const locked = o.classList.contains('is-locked');
        const li = el('li', { role: 'option', 'data-value': o.value, 'aria-selected': String(o.selected),
          class: 'pk__opt' + (locked ? ' is-locked' : '') + (o.disabled ? ' is-full' : '') + (o.dataset.sep ? ' is-sep' : '') });
        if (o.disabled) li.setAttribute('aria-disabled', 'true');
        if (o.title && !locked) li.title = o.title;
        li.append(el('span', { class: 'pk__name' }, o.textContent));
        if (locked && o.title) li.append(el('span', { class: 'pk__why' }, o.title.replace(/^Needs /, '')));
        else if (o.disabled) li.append(el('span', { class: 'pk__why' }, o.dataset.why || taken));
        list.append(li);
      });
    }
    function move(i, scroll = true) {
      items().forEach((li, j) => li.classList.toggle('is-active', j === i));
      active = i;
      const li = items()[i];   // keep the active row in view by scrolling the list only, never the page
      if (scroll && li) { if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop; else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight; }
    }
    function open() {
      render();
      list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      const i = items().findIndex(li => li.dataset.value === sel.value);
      move(i >= 0 ? i : items().findIndex(usable));
      list.focus({ preventScroll: true });
    }
    function close(focus = true) {
      if (list.hidden) return;
      list.hidden = true; btn.setAttribute('aria-expanded', 'false');
      if (focus) btn.focus({ preventScroll: true });
    }
    function choose(li) {
      if (!li || !usable(li)) return;
      const changed = sel.value !== li.dataset.value;
      sel.value = li.dataset.value;
      if (changed && input) sel.dispatchEvent(new Event('input', { bubbles: true }));
      if (changed || !input) sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
      close();
    }
    // show the chosen option on the button (call after the <select> changes in code)
    function sync() {
      const o = sel.selectedOptions[0];
      const locked = !!(o && o.classList.contains('is-locked'));
      sel.classList.toggle('is-locked', locked);
      btn.classList.toggle('is-locked', locked);
      btn.textContent = o && !(placeholder && o.value === '') ? o.textContent : placeholder || (o ? o.textContent : '');
      btn.title = o && o.title || '';
      const add = sel.matches('.perk-add > *') && sel.parentElement.querySelector('.console__btn');   // nothing chosen, nothing to add
      if (add) add.disabled = !sel.value;
      if (!list.hidden) render();
    }
    btn.addEventListener('click', () => (list.hidden ? open() : close()));
    btn.addEventListener('keydown', ev => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(ev.key)) { ev.preventDefault(); open(); }
    });
    list.addEventListener('click', ev => choose(ev.target.closest('.pk__opt')));
    list.addEventListener('mousemove', ev => { const li = ev.target.closest('.pk__opt'); if (li) move(items().indexOf(li), false); });
    list.addEventListener('keydown', ev => {
      const all = items();
      const step = d => { let i = active; do { i += d; } while (all[i] && !usable(all[i])); if (all[i]) move(i); };
      if (ev.key === 'ArrowDown') { ev.preventDefault(); step(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); step(-1); }
      else if (ev.key === 'Home') { ev.preventDefault(); active = -1; step(1); }
      else if (ev.key === 'End') { ev.preventDefault(); active = all.length; step(-1); }
      else if (ev.key === 'PageDown' || ev.key === 'PageUp') { ev.preventDefault(); for (let n = 0; n < 8; n++) step(ev.key === 'PageDown' ? 1 : -1); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(all[active]); }
      else if (ev.key === 'Escape') { ev.preventDefault(); close(); }
      else if (ev.key === 'Tab') close(false);
      else if (ev.key.length === 1 && /\S/.test(ev.key)) {   // type the start of a name to jump to it
        clearTimeout(typedT); typed += ev.key.toLowerCase(); typedT = setTimeout(() => { typed = ''; }, 700);
        const i = all.findIndex(li => usable(li) && li.textContent.replace(/^[\s—–-]+/, '').toLowerCase().startsWith(typed));
        if (i >= 0) move(i);
      }
    });
    document.addEventListener('pointerdown', ev => { if (!box.contains(ev.target)) close(false); });
    return { sync };
  }
  const perkDrop = dropdown(pick, { label: 'Choose a perk', placeholder: 'Choose a perk…' });
  const dimPick = perkDrop.sync;
  const traitDrop = dropdown($('[data-k="trait"]'), { label: 'Trait', input: true });
  // skill books: pick one, Add, and the list keeps what has been read; two-level books choose Basic or Advanced
  const bookPick = $('[data-book-pick]');
  const bookName = (o, k) => (SKILL[k] || ({ psy: 'Psychic Resistance' })[k] || k);
  const bookFx = (b, lvl) => {
    const sk = lvl === 2 && b.adv ? b.adv : b.skill;
    const plus = bookPlus();
    return [...Object.entries(sk).map(([k, v]) => [k, v + plus]), ...Object.entries(b.sec || {})].map(([k, v]) => `+${v}% ${bookName(b, k)}`).join(', ');
  };
  bookPick.innerHTML = '<option value="">Choose a skill book…</option>' +
    ['Linguistic', 'Multi-use', 'Disposable'].map(kind => BOOKS.filter(b => b.kind === kind).map(b =>
      `<option value="${b.id}">${b.name}</option>`).join('')).join('');
  const bookDrop = dropdown(bookPick, { label: 'Choose a skill book', placeholder: 'Choose a skill book…', taken: 'read' });
  function drawBooks() {
    const have = new Set(st.books.map(e => e.id));
    [...bookPick.options].forEach(o => {
      const b = BOOK_BY[o.value]; if (!b) return;
      // a linguistic book can be added again for another language once the last one has its language
      o.disabled = b.ling ? st.books.some(e => e.id === b.id && !e.lang) : have.has(b.id);
      if (b.ling) { o.dataset.why = 'choose its language'; o.title = 'Linguistic · a new language to level 1 or 2'; o.classList.remove('is-locked'); return; }
      o.title = `${b.kind} · ${b.adv ? `Basic ${bookFx(b, 1)} / Advanced ${bookFx(b, 2)}` : bookFx(b, 1)}`;
      o.classList.remove('is-locked');
    });
    if (bookPick.selectedOptions[0] && bookPick.selectedOptions[0].disabled) bookPick.value = '';
    bookDrop.sync();
    out('bookCount').textContent = st.books.length || '';
    const list = out('books');
    list.innerHTML = '';
    st.books.forEach((e, n) => {
      const b = BOOK_BY[e.id]; if (!b) return;
      if (b.ling) {
        const used = st.books.filter(x => x !== e && x.id === e.id).map(x => x.lang);
        const row = e.lang && langRows.some(i => st.f['lang' + i] === e.lang);
        const fx = !e.lang ? 'Choose the language' : `${e.lang} to level ${e.lvl + (bookPlus() ? 1 : 0)}` + (row ? '' : ' · no empty row under Languages');
        list.append(el('li', { class: 'perk sbook sbook--ling', 'data-n': n },
          `<span class="perk__name">${b.name}<small>${b.kind} · ${fx}</small></span>` +
          `<button type="button" class="perk__x" data-f="x" aria-label="Remove ${b.name}">×</button>` +
          `<span class="sbook__ling"><select class="console__select" data-book-lang aria-label="Language of ${b.name}"><option value="">Language…</option>` +
          LANGUAGES.map(x => `<option${x === e.lang ? ' selected' : ''}${used.includes(x) ? ' disabled' : ''}>${x}</option>`).join('') + '</select>' +
          `<span class="sbook__lvl">${[1, 2].map(v => `<button type="button" class="seg${e.lvl === v ? ' is-on' : ''}" data-lvl="${v}">Level ${v}</button>`).join('')}</span></span>`));
        return;
      }
      const li = el('li', { class: 'perk sbook', 'data-n': n },
        `<span class="perk__name">${b.name}<small>${b.kind} · ${bookFx(b, e.lvl)}${b.note ? ` · ${b.note}` : ''}</small></span>` +
        (b.adv ? `<span class="sbook__lvl">${[[1, 'Basic'], [2, 'Advanced']].map(([n, t]) =>
          `<button type="button" class="seg${e.lvl === n ? ' is-on' : ''}" data-lvl="${n}" title="${t}: ${bookFx(b, n)}">${t}</button>`).join('')}</span>` : '<span></span>') +
        `<button type="button" class="perk__x" data-f="x" aria-label="Remove ${b.name}">×</button>`);
      list.append(li);
    });
  }
  $('[data-book-add]').addEventListener('click', () => {
    const id = bookPick.value, ling = id && BOOK_BY[id].ling;
    if (!id || st.books.some(e => e.id === id && !(ling && e.lang))) return;
    st.books.push(ling ? { id, lvl: 1, lang: '' } : { id, lvl: 1 });
    bookPick.value = '';
    save(); calc();
  });
  out('books').addEventListener('click', ev => {
    const li = ev.target.closest('.sbook'); if (!li) return;
    const e = st.books[+li.dataset.n]; if (!e) return;
    const s = ev.target.closest('[data-lvl]');
    if (s) e.lvl = +s.dataset.lvl;
    else if (ev.target.closest('[data-f="x"]')) { st.books = st.books.filter(x => x !== e); dropLang(e.lang); }
    else return;
    settle();
  });
  out('books').addEventListener('change', ev => {   // the sheet's own change handler recalculates after this
    if (!ev.target.matches('[data-book-lang]')) return;
    const e = st.books[+ev.target.closest('.sbook').dataset.n]; if (!e) return;
    const was = e.lang;
    e.lang = ev.target.value;
    dropLang(was);
  });
  // karmic and honorary perks: earned, so no level or rank; tiered perks choose Level 1–3, situational ones On/Off
  const earnPick = $('[data-earned-pick]');
  const earnText = (p, tier) => (p.tiers ? `+5% ${tierSkills(p, tier).map(k => SKILL[k]).join(' · ')}.` : p.text);
  const earnKind = p => (p.medal ? 'Honorary' : 'Karmic');
  // checked against totals, without the perk's own bonus
  const earnMiss = (p, S, K, own) => {
    const r = p.need, miss = [];
    if (!r) return '';
    STATS.forEach(([k]) => { if (r[k] && S[k] < r[k]) miss.push(`${k} ${r[k]}`); });
    if (r.s) Object.entries(r.s).forEach(([k, v]) => { if (K[k] - (own && p.skill && p.skill[k] || 0) < v) miss.push(`${SKILL[k]} ${v}%`); });
    if (r.karma !== undefined && num(st.f.karma, Infinity) > r.karma) miss.push(`Karma ${String(r.karma).replace('-', '−')} or less`);
    if (r.above !== undefined && num(st.f.karma, -Infinity) <= r.above) miss.push(`Karma above ${r.above}`);
    if (r.fluent && langRows.filter(i => st.f['lang' + i] && langLevel(i) >= r.fluent[1]).length < r.fluent[0]) miss.push(`${r.fluent[0]} languages at level ${r.fluent[1] < 5 ? r.fluent[1] + ' or 5' : 5}`);
    if (r.addict && addictions() < r.addict) miss.push(`${r.addict} drug addictions`);
    return miss.length ? 'Needs ' + miss.join(', ') : '';
  };
  earnPick.innerHTML = '<option value="">Choose an earned perk…</option>' +
    EARNED.map((p, i) => `<option value="${p.id}"${i && p.medal && !EARNED[i - 1].medal ? ' data-sep="1"' : ''}>${p.name} · ${earnKind(p)}</option>`).join('');
  const earnDrop = dropdown(earnPick, { label: 'Choose a karmic or honorary perk', placeholder: 'Choose an earned perk…', taken: 'earned' });
  const LEVELS = ['Level 1', 'Level 2', 'Level 3'];
  function drawEarned(S, K) {
    const have = new Set(st.earned.map(e => e.id));
    [...earnPick.options].forEach(o => {
      const p = EARNED_BY[o.value]; if (!p) return;
      o.disabled = have.has(p.id);
      const miss = o.disabled ? '' : earnMiss(p, S, K);
      o.classList.toggle('is-locked', !!miss);
      o.title = miss || (p.req ? `Requires: ${p.req}. ` : '') + (p.tiers ? 'Level 3: ' + earnText(p, 3) : p.text);
    });
    if (earnPick.selectedOptions[0] && earnPick.selectedOptions[0].disabled) earnPick.value = '';
    earnDrop.sync();
    out('earnedCount').textContent = st.earned.length || '';
    const list = out('earned');
    list.innerHTML = '';
    st.earned.forEach(e => {
      const p = EARNED_BY[e.id]; if (!p) return;
      const miss = earnMiss(p, S, K, true), tier = e.tier || 1;
      const segs = p.tiers ? LEVELS.map((t, i) => [`data-tier="${i + 1}"`, t, tier === i + 1, earnText(p, i + 1)])
        : p.on ? [['data-on="0"', 'Off', !e.on, 'Not in effect'], ['data-on="1"', 'On', !!e.on, 'In effect now']] : [];
      list.append(el('li', { class: 'perk sbook', 'data-id': p.id },
        `<span class="perk__name">${p.name}<small>${earnKind(p)} · ${earnText(p, tier)}</small>${miss ? `<span class="perk__warn">⚠ ${miss}</span>` : ''}</span>` +
        `<span class="sbook__lvl">${segs.map(([d, t, on, tt]) =>
          `<button type="button" class="seg${on ? ' is-on' : ''}" ${d} aria-pressed="${on}" title="${tt}">${t}</button>`).join('')}</span>` +
        `<button type="button" class="perk__x" data-f="x" aria-label="Remove ${p.name}">×</button>`));
    });
  }
  $('[data-earned-add]').addEventListener('click', () => {
    const id = earnPick.value; if (!id || st.earned.some(e => e.id === id)) return;
    st.earned.push(EARNED_BY[id].tiers ? { id, tier: 1 } : { id });
    earnPick.value = '';
    save(); calc();
  });
  out('earned').addEventListener('click', ev => {
    const li = ev.target.closest('.sbook'); if (!li) return;
    const e = st.earned.find(x => x.id === li.dataset.id); if (!e) return;
    const t = ev.target.closest('[data-tier]'), o = ev.target.closest('[data-on]');
    if (t) e.tier = +t.dataset.tier;
    else if (o) e.on = o.dataset.on === '1';
    else if (ev.target.closest('[data-f="x"]')) st.earned = st.earned.filter(x => x !== e);
    else return;
    settle();
  });
  // background and training skill points: a typed amount is released to the character on Add
  const xspIn = $('[data-xsp-in]'), xspAdd = $('[data-xsp-add]');
  const xspTidy = () => { xspIn.value = xspIn.value.replace(/\D/g, '').slice(0, 2); xspAdd.disabled = !+xspIn.value; };
  xspIn.addEventListener('input', xspTidy);
  xspIn.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); xspAdd.click(); } });
  xspAdd.addEventListener('click', () => {
    const n = +xspIn.value; if (!n) return;
    st.xsp += n;
    xspIn.value = ''; xspTidy();
    save(); calc();
  });
  out('xspSum').addEventListener('click', ev => { if (ev.target.closest('[data-xsp-x]')) { st.xsp = 0; settle(); } });
  // requirements: checked against totals, without the perk's own bonus
  function checkReq(p, e, L, M, S, K) {
    const r = p.req, miss = [];
    if (e.at < p.lvl) miss.push(`level ${p.lvl}`);
    if (e.at > L) miss.push(`taken above level ${L}`);
    const own = { stats: {}, skills: {} };
    if (p.fx) {
      const tmp = { stats: {}, skills: {}, secs: {}, flag: { tags: 0 }, push: M.push, stat: M.stat, skill: M.skill, sec() {}, ac() {}, dt() {}, hp() {}, sp() {}, spLvl() {}, mp() {} };
      p.fx(tmp, e.rank, e, '', L);
      Object.entries(tmp.stats).forEach(([k, l]) => { own.stats[k] = sum(l, S); });
      Object.entries(tmp.skills).forEach(([k, l]) => { own.skills[k] = sum(l, S); });
    }
    const stat = k => S[k] - (own.stats[k] || 0);
    const skill = k => K[k] - (own.skills[k] || 0);
    STATS.forEach(([k]) => { if (r[k] && stat(k) < r[k]) miss.push(`${k} ${r[k]}`); });
    if (r.max) Object.entries(r.max).forEach(([k, v]) => { if (stat(k) > v) miss.push(`${k} ${v} or less`); });
    if (r.below && stat(r.below) >= 10) miss.push(`${r.below} below racial max`);
    if (r.s) Object.entries(r.s).forEach(([k, v]) => { if (skill(k) < v) miss.push(`${SKILL[k]} ${v}%`); });
    if (r.any && !r.any[0].some(k => skill(k) >= r.any[1])) miss.push(r.any[0].map(k => SKILL[k]).join(' or ') + ` ${r.any[1]}%`);
    if (r.karma && num(st.f.karma, -Infinity) < r.karma) miss.push(`Karma ${r.karma}+`);
    return miss.length ? 'Needs ' + miss.join(', ') : '';
  }
  $('[data-perk-add]').addEventListener('click', () => {
    const id = pick.value; if (!PERK[id]) return;
    const p = PERK[id], e = st.perks.find(x => x.id === id);
    if (e) { if (e.rank < p.ranks) e.rank++; }
    else st.perks.push({ id, rank: 1, at: Math.max(1, Math.round(num(st.f.level, 1))) });
    pick.value = '';   // the next Add needs a new choice
    save(); calc();
  });
  // removing works on the first click even when a field in the row was just edited (leaving it would redraw the list)
  root.addEventListener('mousedown', ev => { if (ev.target.closest('.perk__x')) ev.preventDefault(); });
  out('perks').addEventListener('change', ev => {
    const li = ev.target.closest('.perk'); if (!li) return;
    const e = st.perks.find(x => x.id === li.dataset.id); if (!e) return;
    const p = PERK[e.id];
    if (ev.target.dataset.f === 'rank') e.rank = Math.max(1, Math.min(p.ranks, Math.round(num(ev.target.value, 1))));
    if (ev.target.dataset.f === 'at') e.at = Math.max(1, Math.min(99, Math.round(num(ev.target.value, 1))));
    settle();
  });
  out('perks').addEventListener('click', ev => {
    const s = ev.target.closest('.perk__step');
    if (s) {
      const e = st.perks.find(x => x.id === s.closest('.perk').dataset.id); if (!e) return;
      const f = s.dataset.for, max = f === 'rank' ? PERK[e.id].ranks : 99;
      e[f] = Math.max(1, Math.min(max, e[f] + +s.dataset.step));
      settle(); return;
    }
    const x = ev.target.closest('[data-f="x"]'); if (!x) return;
    st.perks = st.perks.filter(e => e.id !== x.closest('.perk').dataset.id);
    settle();
  });

  out('langs').addEventListener('change', ev => {   // the sheet's own change handler recalculates after this
    if (ev.target.matches('[data-lang-level]')) st.pips['lang' + ev.target.closest('.cs-lang').dataset.lang] = +ev.target.value;
  });

  /* ---------- portrait ---------- */
  const photoBox = $('.cs-photo'), photoIn = $('[data-photo="file"]');
  function drawPhoto() {
    const pic = out('photo'), has = !!st.photo;
    if (has) pic.src = st.photo; else pic.removeAttribute('src');
    pic.hidden = !has;
    $('[data-photo="remove"]').hidden = !has;
    photoBox.classList.toggle('has-pic', has);
    $('[data-photo="pick"]').textContent = has ? 'Change photo' : 'Add photo';
  }
  $('[data-photo="pick"]').addEventListener('click', () => { photoIn.value = ''; photoIn.click(); });
  $('[data-photo="remove"]').addEventListener('click', () => { st.photo = ''; drawPhoto(); save(); });
  photoIn.addEventListener('change', () => {
    const file = photoIn.files[0]; if (!file) return;
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {   // crop to the card's picture area (684 x 1014 in the PSD) and keep it small enough for the browser's storage
      const W = 684, H = 1014, c = document.createElement('canvas'), g = c.getContext('2d');
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      c.width = W; c.height = H;
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);   // transparent pictures: white lets the card show through
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      const px = g.getImageData(0, 0, W, H), d = px.data;   // black and white, like the photos of the time
      for (let n = 0; n < d.length; n += 4) d[n] = d[n + 1] = d[n + 2] = .299 * d[n] + .587 * d[n + 1] + .114 * d[n + 2];
      g.putImageData(px, 0, 0);
      URL.revokeObjectURL(url);
      st.photo = c.toDataURL('image/jpeg', .85);
      drawPhoto(); save();
    };
    img.onerror = () => { URL.revokeObjectURL(url); alert('This file could not be opened as a picture. Try a JPG or PNG.'); };
    img.src = url;
  });

  /* ---------- inputs ---------- */
  function fill() {
    st.pips.mh = +st.f.mental || 0;   // keep the circles in step with the Mental injuries list
    drawAmmo('l'); drawAmmo('r'); drawPhoto();
    ADDICT.forEach(k => {
      const box = $(`[data-k="${k}"]`), own = st.f[k];
      box.innerHTML = '<option value="">—</option>' + ADDICTIVE.map(([id, name]) => `<option value="${id}">${name}</option>`).join('');
      if (own && !ADDICTIVE.some(([id]) => id === own)) box.append(new Option(own, own));   // written by hand on an older sheet
    });
    // Flaws holds two rows: it wraps by itself, takes no line breaks and stops when the rows are full
    const flaws = $('[data-k="flaws"]'), full = () => flaws.scrollHeight > flaws.clientHeight + 1;
    let was = '';
    flaws.onkeydown = ev => { if (ev.key === 'Enter') ev.preventDefault(); };
    flaws.onbeforeinput = () => { was = flaws.value; };
    flaws.onscroll = () => { flaws.scrollTop = 0; };
    flaws.oninput = () => {
      const now = flaws.value;
      if (now.length <= was.length || !full()) return;
      if (now.length === was.length + 1) { const p = flaws.selectionStart - 1; flaws.value = was; flaws.setSelectionRange(p, p); return; }
      while (full() && flaws.value.length > was.length) flaws.value = flaws.value.slice(0, -1);   // a long paste is cut to fit
    };
    $$('[data-k]').forEach(i => { const v = st.f[i.dataset.k]; i.value = v == null ? '' : v; });
  }
  root.addEventListener('input', ev => {
    const k = ev.target.dataset && ev.target.dataset.k; if (!k) return;
    if (/^p_/.test(k) && ev.target.value !== '') {
      // skill points: never spend more than are available
      const mine = Math.max(0, Math.round(num(st.f[k]))), room = Math.max(0, spState.total - (spState.spent - mine));
      const v = Math.min(Math.max(0, Math.round(num(ev.target.value))), room);
      if (String(v) !== ev.target.value) ev.target.value = v;
    }
    st.f[k] = ev.target.value;
    if (k === 'mental') st.pips.mh = +ev.target.value || 0;
    if (/^lang\d$/.test(k) && !ev.target.value) st.pips[k] = 0;   // an emptied row loses its level too
    if (ev.target.dataset.weapon) pickWeapon(ev.target.dataset.weapon);
    if (ev.target.dataset.ammo) pickAmmo(ev.target.dataset.ammo);
    save(); calc();
  });
  // when fewer points are available (lower level, IN, trait or perk), take back the excess from the bottom of the list
  function settle() {
    calc();
    let over = spState.spent - spState.total;
    for (let i = SKILLS.length - 1; i >= 0 && over > 0; i--) {
      const k = 'p_' + SKILLS[i][0], have = Math.max(0, Math.round(num(st.f[k])));
      const take = Math.min(have, over);
      if (take) { st.f[k] = have - take || ''; over -= take; $(`[data-k="${k}"]`).value = st.f[k]; }
    }
    calc(); save();
  }
  root.addEventListener('change', ev => {   // tidy numbers when a field is left
    const i = ev.target;
    if (i === pick || i === bookPick || i === earnPick) return;   // choosing a perk or a book changes nothing until Add
    if (i.dataset && i.dataset.k && i.type === 'number') {
      if (/^b_/.test(i.dataset.k)) i.value = st.f[i.dataset.k] = Math.max(1, Math.min(10, Math.round(num(i.value, 5))));
      if (i.dataset.k === 'level') i.value = st.f.level = Math.max(1, Math.round(num(i.value, 1)));
    }
    settle();
  });
  out('skills').addEventListener('click', ev => {
    const b = ev.target.closest('.tag'); if (!b || b.disabled) return;
    const id = b.closest('tr').dataset.skill;
    st.tags = st.tags.includes(id) ? st.tags.filter(x => x !== id) : [...st.tags, id];
    save(); calc();
  });
  $$('.seg').forEach(b => b.addEventListener('click', () => { st.time = b.dataset.time; save(); calc(); }));

  // Print / PDF: mark the sheet's ancestors so the print CSS can drop everything else (display:none, no blank pages)
  const sheetEl = document.querySelector('.csheet');
  const keepPath = on => { for (let el = sheetEl.parentElement; el && el !== document.documentElement; el = el.parentElement) el.classList.toggle('print-keep', on); };
  root.querySelector('[data-act="print"]').addEventListener('click', () => {
    keepPath(true);
    document.documentElement.classList.add('print-sheet');
    window.print();
  });
  window.addEventListener('afterprint', () => { document.documentElement.classList.remove('print-sheet'); keepPath(false); });
  // Save / open: the whole sheet state as a .json file the player keeps and can open again to go on editing
  const FILE_TAG = 'sleeping-horror-character-sheet';
  const blank = () => { const d = DEFAULT(); STATS.forEach(([k]) => { d.f['b_' + k] = 5; }); return JSON.stringify(d); };
  root.querySelectorAll('[data-act="save"]').forEach(b => b.addEventListener('click', () => {
    const data = JSON.stringify({ format: FILE_TAG, version: 1, saved: new Date().toISOString(), sheet: st }, null, 1);
    const name = String(st.f.name || 'character').trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'character';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = `${name}.sheet.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }));
  const fileIn = root.querySelector('[data-act="loadfile"]');
  root.querySelectorAll('[data-act="load"]').forEach(b => b.addEventListener('click', () => { fileIn.value = ''; fileIn.click(); }));
  fileIn.addEventListener('change', () => {
    const file = fileIn.files[0];
    if (!file) return;
    file.text().then(txt => {
      let s;
      try { const j = JSON.parse(txt); s = j && j.format === FILE_TAG ? j.sheet : j; } catch (e) { s = null; }
      if (!s || typeof s !== 'object' || !s.f || typeof s.f !== 'object') { alert('This file is not a saved Sleeping Horror character sheet.'); return; }
      if (JSON.stringify(st) !== blank() && !confirm(`Replace the current sheet with “${s.f.name || file.name}”?`)) return;
      st = upgrade(Object.assign(DEFAULT(), s));
      STATS.forEach(([k]) => { if (st.f['b_' + k] == null) st.f['b_' + k] = 5; });
      save(); fill(); calc();
    });
  });
  root.querySelectorAll('[data-act="reset"]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Clear the whole character sheet?')) return;
    st = DEFAULT();
    STATS.forEach(([k]) => { st.f['b_' + k] = 5; });
    save(); fill(); calc();
  }));

  fill();
  calc();
})();
