import test from 'node:test';
import assert from 'node:assert/strict';
import { titleCase, titleLabels, tidyTime, tidyWhen } from '../text.mjs';

const same = (pairs) => { for (const [from, to] of pairs) { assert.equal(titleCase(from), to); assert.equal(titleCase(to), to, `running it twice changes "${to}"`); } };

test('capitalizes main words and keeps small ones lowercase', () => same([
  ['Take breaks!', 'Take Breaks!'],
  ['Find your chapter', 'Find Your Chapter'],
  ['How Does A Good Diet Affect Teen Mental Health?', 'How Does a Good Diet Affect Teen Mental Health?'],
  ['Concussions: How do they affect you and how can you manage them?', 'Concussions: How Do They Affect You and How Can You Manage Them?'],
]));
test('capitalizes the first and last word, and the word after a colon or dash', () => same([
  ['what are you waiting for', 'What Are You Waiting For'],
  ['Leptin and Ghrelin: the Two Hormones to Eating', 'Leptin and Ghrelin: The Two Hormones to Eating'],
  ["The Food Pyramid is a Lie - Here's Why", "The Food Pyramid Is a Lie - Here's Why"],
  ['Saturated Fat: What is it?', 'Saturated Fat: What Is It?'],
]));
test('tames shouting but keeps acronyms and brand names', () => same([
  ['ABOUT CHLOE:', 'About Chloe'],
  ['Minimize So You Can MAXIMIZE', 'Minimize So You Can Maximize'],
  ['HIIT portion', 'HIIT Portion'],
  ['External resources from the *Law Center:*', 'External Resources from the *Law Center*'],
  ['MAY 4TH', 'May 4th'],
  ['Tiktok Addiction', 'TikTok Addiction'],
  ['T.H. Rogers Chapter', 'T.H. Rogers Chapter'],
  ['UT Austin Chapter', 'UT Austin Chapter'],
]));
test('handles hyphens, versus, collaborations and links', () => same([
  ['Well-being and stressed-out teens', 'Well-Being and Stressed-Out Teens'],
  ['10 minutes of at-home leg workout', '10 Minutes of At-Home Leg Workout'],
  ['Tug-of-War', 'Tug-of-War'],
  ['What Was VS What Can Be', 'What Was vs. What Can Be'],
  ['PEA x The Joyful Path', 'PEA x The Joyful Path'],
  ['Analysis - [Study 1](https://example.org/a-b/)', 'Analysis - [Study 1](https://example.org/a-b/)'],
]));
test('leaves whole sentences alone', () => same([
  ['Skinnier people have faster metabolisms than everybody else does.', 'Skinnier people have faster metabolisms than everybody else does.'],
]));
test('knows the vegetable from the association, and other words that are only sometimes acronyms', () => same([
  ['What do you call an angry pea?', 'What Do You Call an Angry Pea?'],
  ["Did you hear about PEA's open peer dialogue?", "Did You Hear About PEA's Open Peer Dialogue?"],
  ['26 PEA Jokes to Make You a Happy Pea', '26 PEA Jokes to Make You a Happy Pea'],
  ['PEA IS A VENDOR AT THE HEALTH AND WELLNESS FAIR!!', 'PEA Is a Vendor at the Health and Wellness Fair!!'],
  ['Spicy Mayo Shrimp rice', 'Spicy Mayo Shrimp Rice'],
  ['Soccer at Rice University', 'Soccer at Rice University'],
  ['Apply RICE Therapy', 'Apply RICE Therapy'],
  ['40% of the US population', '40% of the US Population'],
  ['tell us about it', 'Tell Us About It'],
  ['24. CONTACT US', '24. Contact Us'],
]));
test('keeps medical, legal and school acronyms', () => same([
  ['Walk with a Doc: Meena Julapalli, MD', 'Walk with a Doc: Meena Julapalli, MD'],
  ['How SSD Causes Shortness of Breath', 'How SSD Causes Shortness of Breath'],
  ['Cognitive Behavioral Therapy (CBT)', 'Cognitive Behavioral Therapy (CBT)'],
  ['7. HPV', '7. HPV'],
  ['5. TLDR: What to keep in mind', '5. TLDR: What to Keep in Mind'],
  ['Your California privacy rights (CCPA/CPRA)', 'Your California Privacy Rights (CCPA/CPRA)'],
  ['PEA is a partner with HWS!', 'PEA Is a Partner with HWS!'],
  ['WLA Track Meet', 'WLA Track Meet'],
  ['How the COVID-19 Pandemic Still Affects Teens', 'How the COVID-19 Pandemic Still Affects Teens'],
  ['SAD: Seasonal Affective Disorder', 'SAD: Seasonal Affective Disorder'],
  ['Linkedin', 'LinkedIn'],
  ['FREE RSVP FOR THE FAIR!', 'Free RSVP for the Fair!'],
  ['Donate Here on the HAND (Have a Nice Day) App!', 'Donate Here on the HAND (Have a Nice Day) App!'],
]));
test('writes the time of day in capitals, but not the word "am"', () => same([
  ['10 am - 2 pm @ Forest Brook Middle School', '10 AM - 2 PM @ Forest Brook Middle School'],
  ['Why am I not getting defined Abs?', 'Why Am I Not Getting Defined Abs?'],
]));
test('spells out w/ and leaves jokes and addresses alone', () => same([
  ['Destress Yoga w/Memorial Chapter', 'Destress Yoga with Memorial Chapter'],
  ['Laughing Yoga w/ Bellaire Chapter', 'Laughing Yoga with Bellaire Chapter'],
  ['EVENT: SpOoKy FiElD dAy 10/28', 'Event: SpOoKy FiElD dAy 10/28'],
  ['uyt101.happypea.org', 'uyt101.happypea.org'],
  ['https://www.healthline.com/health/sweat-what-is-it', 'https://www.healthline.com/health/sweat-what-is-it'],
  ["Let's Go On a Hike! ft. Wildlife Photography Competition", "Let's Go on a Hike! ft. Wildlife Photography Competition"],
  ['\\#3 "Digital Wellbeing" setting for Android', '\\#3 "Digital Wellbeing" Setting for Android'],
  ['"Screen Time" for iPhone', '"Screen Time" for iPhone'],
  ['28 of every 100', '28 of Every 100'],
]));
test('capitalizes a small word stranded before punctuation, but not one that trails off', () => same([
  ['What do vegetables wish for, more than anything?', 'What Do Vegetables Wish For, More Than Anything?'],
  ["How To: President's Volunteer Service Award", "How To: President's Volunteer Service Award"],
  ['The Benefits of...', 'The Benefits of...'],
  ['10 minutes of...running', '10 Minutes of...Running'],
  ['That sounds like it sucks. the fix', 'That Sounds Like It Sucks. The Fix'],
]));
test('labels, standalone links and list items follow the same rules inside a page', () => {
  const cases = [
    ['**Growth hormone:** Promotes growth', '**Growth Hormone:** Promotes growth'],
    ['- **Quad stretch**: Pull one foot', '- **Quad Stretch**: Pull one foot'],
    ['- **Jump lunges-** this one', '- **Jump Lunges-** this one'],
    ['**symptoms**:', '**Symptoms**:'],
    ['**Calling ALL TEENS!**', '**Calling All Teens!**'],
    ['CAUSES:', 'Causes:'],
    ['HOW TO GET:', 'How to Get:'],
    ['[Read more about HIIT workouts](/a-b)', '[Read More About HIIT Workouts](/a-b)'],
    ['- [1. OUR SERVICES](#services)', '- [1. Our Services](#services)'],
    ['- [potassium](/x)', '- [Potassium](/x)'],
    ['- drink water\n- *rest*', '- Drink water\n- *Rest*'],
    ['2) apples', '2) Apples'],
  ];
  for (const [from, to] of cases) { assert.equal(titleLabels(from), to); assert.equal(titleLabels(to), to); }
});
test('leaves sentences, emphasis and addresses inside a page alone', () => {
  for (const same of [
    '**Avoid distractions.** Try a quiet room.',
    '**Social anxiety** can make it hard to talk.',
    'Read [our guide](/x) first.',
    '**A great part about this workout** is that it is short.',
    '- pH balance',
    '- https://example.org/a',
    '- example.org/a',
    '[https://example.org/a-b](https://example.org/a-b)',
    '- 2 cups oats',
  ]) assert.equal(titleLabels(same), same);
});
test('writes times one way', () => {
  assert.equal(tidyTime('6-8 pm'), '6–8 PM');
  assert.equal(tidyTime('10am-12pm'), '10 AM–12 PM');
  assert.equal(tidyTime('6:00 - 7:30 P.M.'), '6–7:30 PM');
  assert.equal(tidyTime('10:30 AM - 12:30 PM'), '10:30 AM–12:30 PM');
  assert.equal(tidyTime('4:15 PM'), '4:15 PM');
  assert.equal(tidyTime(''), '');
  assert.equal(tidyTime('10AM - 12PM'), '10 AM–12 PM');
  assert.equal(tidyTime('6 PM - 8 PM'), '6–8 PM');
  assert.equal(tidyTime('10–11:30 AM'), '10–11:30 AM');
  assert.equal(tidyTime('15 mins'), '15 mins');
});
test('works out a missing AM or PM when the range crosses noon', () => {
  assert.equal(tidyTime('10-12 am'), '10 AM–12 PM');
  assert.equal(tidyTime('10-12 pm'), '10 AM–12 PM');
  assert.equal(tidyTime('11-1 pm'), '11 AM–1 PM');
  assert.equal(tidyTime('12-2 pm'), '12–2 PM');
});
test('writing a time twice changes nothing', () => {
  for (const t of ['10-12 am', '6-8 pm', '10am-12pm', '4:15 PM', '24-48hrs']) assert.equal(tidyTime(tidyTime(t)), tidyTime(t));
});
test('splits a chapter event into its time and place', () => {
  const cases = [
    ['Sunday, October 20th, 2024 4-6 PM @Mayor Jim McConn Memorial Ballfield', '4–6 PM', 'Mayor Jim McConn Memorial Ballfield'],
    ['May 31st, 2025 2-4 pm', '2–4 PM', ''],
    ['May 25th, 2024 9 am Westbury Park, biking to Three Brothers Bakery', '9 AM', 'Westbury Park, biking to Three Brothers Bakery'],
    ['May 25th, 2024, 7:00-8:30 PM West U Rec Center', '7–8:30 PM', 'West U Rec Center'],
    ['July 6th, 2024 6:30-8:30 pm @ Condit Elementary School Event-recap reel^', '6:30–8:30 PM', 'Condit Elementary School'],
    ['April 7, 2026 4:15 PM Briarwood School 12207 Whittington Drive', '4:15 PM', 'Briarwood School, 12207 Whittington Drive'],
    ['December 21st, 2024 2-4 pm @ 1300 Seagler Rd. Houston, TX 77042', '2–4 PM', '1300 Seagler Rd., Houston, TX 77042'],
    ['6-8 pm @ 1101 E Memorial Loop Dr, Houston, TX, 77007', '6–8 PM', '1101 E Memorial Loop Dr, Houston, TX 77007'],
    ['November 15th, 2024 6:30-8:30 pm @ 1101 E Memorial Loop Dr, Houston TX 77007', '6:30–8:30 PM', '1101 E Memorial Loop Dr, Houston, TX 77007'],
    ['February 22, 2026 4 - 6 pm @ ROE Spark Park, 2008 Kirby Dr., Houston, Texas 77019', '4–6 PM', 'ROE Spark Park, 2008 Kirby Dr., Houston, TX 77019'],
    ['October 26th, 2024, 10 AM - 12 PM @ Pine Park 4344 Cross Creek Bend Ln, Fulshear TX', '10 AM–12 PM', 'Pine Park, 4344 Cross Creek Bend Ln, Fulshear, TX'],
    ['June 12th, 2025 6:30 - 8:30 PM @ 24 Hour Fitness in Rice Village', '6:30–8:30 PM', '24 Hour Fitness in Rice Village'],
    ['Sports every other week at parks around Bellaire', '', ''],
    ['', '', ''],
  ];
  for (const [when, time, place] of cases) assert.deepEqual(tidyWhen(when), { time, place }, when);
  assert.deepEqual(tidyWhen('POSTPONED to January 26th, 2025 4:30-6:30 PM 10000 Towne Lake Pkwy, Cypress TX'), { time: '4:30–6:30 PM', place: '10000 Towne Lake Pkwy, Cypress, TX', note: 'Postponed' });
});
