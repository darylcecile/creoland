// Each column is a thread: its six jobs run on successive visits to the team.
interface Portfolio {
  name: string
  focus: RegExp
  outcomes: string[]
  jobs: string[]
}

export const portfolios: Portfolio[] = [
  {
    name: 'Community radio', focus: /radio|music|news|phone|media|interview|introduc|greet|opinion|story|sound/i,
    outcomes: [
      'Fisher families’ dawn bulletin', 'Schoolyard riddles show', 'Cyclone shelter call-in', 'Lost property hour',
      'Market price roundup', 'Sega musicians’ roundtable', 'Grandparents’ bedtime serial', 'Last bus alerts',
      'Local football commentary', 'Rain gauge report', 'Kitchen tips exchange', 'New neighbours’ introductions',
      'Harbour workers’ requests', 'Teen science questions', 'Growers’ planting diary', 'Library book reviews',
      'Community job notices', 'Sunday dedication show', 'Quiet sounds of the forest', 'Island language phone-in',
    ],
    jobs: [
      'Ask listeners which question should open the show.', 'Find a guest and agree what can go on air.',
      'Time the introduction against the station break.', 'Check a disputed detail with a second source.',
      'Replace a withdrawn clip with an approved summary.', 'Send the final cut to the presenter and file the credits.',
    ],
  },
  {
    name: 'Market purchasing', focus: /market|shop|price|money|buy|cost|count|number|fruit|clothes|bargain|payment/i,
    outcomes: [
      'School fruit baskets', 'Shared spice order', 'Reusable bag exchange', 'Fish stall ice reserve',
      'Seedling swap table', 'Banana growers’ price board', 'Community sewing kit', 'Canteen rice store',
      'Crate deposit register', 'Repair café spare parts', 'Tea stall cup supply', 'Shelter pantry stock',
      'Craft fair fabric rolls', 'Neighbourhood soap order', 'Festival lantern supplies', 'Paper wrapping station',
      'Garden tool pool', 'Pop-up bookstall stock', 'Bakery flour contract', 'Surplus vegetable boxes',
    ],
    jobs: [
      'Collect quantities from each buyer.', 'Compare the stall offers including deposits.',
      'Reserve a batch within the group budget.', 'Inspect the goods against the order slip.',
      'Negotiate a credit for the short delivery.', 'Divide the purchase and return the change.',
    ],
  },
  {
    name: 'Community kitchen', focus: /food|cook|drink|dinner|lunch|kitchen|recipe|fruit|meal|breakfast|eat|restaurant|tea/i,
    outcomes: [
      'Dholl puri lunch service', 'Gateaux piments tasting', 'Alouda stand', 'Coconut water refill cart',
      'Vegetarian picnic menu', 'Family pickle recipe cards', 'Tea pickers’ breakfast', 'After-school snack trays',
      'Fruit salad workshop', 'Community soup pots', 'Roti rolling class', 'No-chilli supper option',
      'Market leftovers menu', 'Shared bread oven rota', 'Cassava cake sale', 'Packed hiking lunches',
      'Night shift hot meals', 'Garden herb tasting', 'Family feast seating plan', 'Reusable lunch tin service',
    ],
    jobs: [
      'Check guest numbers and dietary requests.', 'Source ingredients and confirm substitutions.',
      'Allocate prep stations in cooking order.', 'Run a small tasting and record feedback.',
      'Set aside the separately labelled portions.', 'Serve the last group and collect the reusable dishes.',
    ],
  },
  {
    name: 'Deliveries', focus: /deliver|post|parcel|address|location|direction|lost|return|request|home|neighbour|telephone/i,
    outcomes: [
      'Library doorstep loans', 'Flower deliveries', 'Tailor’s fitting parcels', 'Sports kit transfer',
      'School report envelopes', 'Instrument case collection', 'Clinic linen run', 'Mobile pantry rounds',
      'Farm egg subscriptions', 'Bakery morning drop', 'Newspaper rounds', 'Festival costume returns',
      'Museum print exchange', 'Lost key reunion', 'Wedding invitation circuit', 'Seed bank distribution',
      'Appliance repair pickup', 'Raincoat lending rounds', 'Laundry bundle service', 'Volunteer mail relay',
    ],
    jobs: [
      'Verify the recipient and the delivery address.', 'Mark fragile bundles and group them by stop.',
      'Arrange a pickup around opening hours.', 'Trace a parcel with a smudged label.',
      'Agree a new handover for a missed delivery.', 'Match signed receipts to the dispatch book.',
    ],
  },
  {
    name: 'Bus operations', focus: /bus|travel|time|trip|transport|appointment|station|direction|delay|schedule|route|ticket/i,
    outcomes: [
      'Market-day connection', 'Late rehearsal return', 'School express', 'Hospital visiting shuttle',
      'Step-free interchange', 'First boat transfer', 'Rain diversion map', 'Sunday family pass',
      'Harvest workers’ service', 'Temporary bridge bypass', 'Evening class feeder', 'Stadium match special',
      'Beach cleanup charter', 'Museum loop', 'Driver relief roster', 'Bicycle carriage trial',
      'Lost ticket desk', 'Holiday timetable', 'Request stop signs', 'Night market circular',
    ],
    jobs: [
      'Interview passengers about their last possible arrival.', 'Count seats and cargo space at the stop.',
      'Compare departures with the onward connection.', 'Trial the route and report the transfer point.',
      'Find a fallback for passengers who missed the link.', 'Publish the revised timetable with the conductor.',
    ],
  },
  {
    name: 'Cycle workshop', focus: /bike|cycle|repair|tools|workshop|borrow|return|help|road|safety|problem|work/i,
    outcomes: [
      'Children’s loan fleet', 'Cargo bike conversion', 'Rainproof pannier sets', 'School helmet library',
      'Night ride light kits', 'Puncture repair bench', 'Community pump stations', 'Market bike parking',
      'Reflector fitting day', 'Courier brake checks', 'Beachside rust treatment', 'Trail wheel rebuilds',
      'Tandem hire service', 'Retired frame salvage', 'Chain care clinic', 'Lock replacement desk',
      'Adaptive pedal fittings', 'Mobile mechanic rounds', 'Visitor rental returns', 'Beginner balance course',
    ],
    jobs: [
      'Ask the riders where they need support.', 'Inspect the equipment with a mechanic.',
      'Set aside parts and book a workbench.', 'Pair a trainee with a qualified supervisor.',
      'Reschedule a failed safety inspection.', 'Return the checked equipment and explain care instructions.',
    ],
  },
  {
    name: 'Tea cooperative', focus: /tea|farm|garden|plant|weather|nature|rain|land|job|season|work|time|group/i,
    outcomes: [
      'Nursery shade beds', 'Picker training rota', 'Tea leaf grading chart', 'Compost collection bays',
      'Spring water log', 'Drying rack expansion', 'Vanilla tea blend', 'Tasting room flights',
      'Smallholder sales ledger', 'Rain shelter network', 'Field boundary markers', 'Leaf basket repairs',
      'Factory tour script', 'Refillable tea tins', 'Harvest forecast map', 'Slope erosion survey',
      'Windbreak planting plan', 'Wildflower field margins', 'Worker rest shelters', 'Tea parcel labels',
    ],
    jobs: [
      'Compare field notes with the last harvest.', 'Check the weather window with growers.',
      'Split tasks between the field and factory teams.', 'Trace a sample to its plot.',
      'Adjust the shift after a delayed collection.', 'Show the cooperative what changed and record its vote.',
    ],
  },
  {
    name: 'Lagoon stewardship', focus: /sea|fish|beach|lagoon|water|boat|coast|animal|weather|ocean|environment|nature/i,
    outcomes: [
      'Mangrove nursery', 'Ghost net reports', 'Reef visitor code', 'Shore litter census',
      'Seagrass viewing guide', 'Boat noise agreement', 'Tide marker records', 'Turtle sighting hotline',
      'Beach access map', 'Reef-safe anchoring notices', 'Reusable bait containers', 'River mouth photo points',
      'Lagoon bird count', 'Pier waste sorting bins', 'Storm debris register', 'Fishing line collection',
      'Low tide school visits', 'Coastal shade planting', 'Snorkel briefing cards', 'Harbour runoff watch',
    ],
    jobs: [
      'Ask boat crews where conditions changed.', 'Mark a safe observation point on land.',
      'Compare two sightings to remove double counts.', 'Assign a shore team around the tide window.',
      'Move the survey away from a nesting area.', 'Give the ranger the findings and a public notice.',
    ],
  },
  {
    name: 'Forest trails', focus: /forest|walk|trail|hike|mountain|bird|animal|plant|nature|direction|weather|outdoor|environment/i,
    outcomes: [
      'Ebony tree walk', 'Birdwatching hides', 'Waterfall viewpoint', 'Picnic shelter repairs',
      'Wet path detour', 'Trailhead boot wash', 'Native seed register', 'Ridge route markers',
      'Quiet forest hours', 'Accessible short loop', 'Orchard heritage path', 'Night walk briefing',
      'Ranger check-in board', 'River crossing warnings', 'School nature hunt', 'Invasive plant map',
      'Forest sound library', 'Hiker refill stations', 'Lookout capacity signs', 'Volunteer patrol sectors',
    ],
    jobs: [
      'Collect walkers’ reports at the trailhead.', 'Locate the last clear landmark.',
      'Compare a short route with a gentler slope.', 'Test the directions with a first-time walker.',
      'Reroute the group around a closed section.', 'Hand updated trail notes to the ranger.',
    ],
  },
  {
    name: 'Oral history', focus: /story|past|family|history|memories|child|parent|relative|tradition|language|culture|person|neighbour/i,
    outcomes: [
      'Boatbuilders’ portraits', 'School bell memories', 'Grandmothers’ cooking stories', 'Old station timeline',
      'Street name recordings', 'Ravann makers’ interviews', 'Neighbourhood photo captions', 'First radio recollections',
      'Cane harvest recollections', 'Wedding outfit exhibition', 'Port workers’ memoirs', 'Family migration map',
      'Courtyard games booklet', 'Handwritten letter exhibition', 'Cyclone recovery accounts', 'Market traders’ voices',
      'Childhood songs index', 'Fishing terms glossary', 'First bicycle interviews', 'Multilingual family album',
    ],
    jobs: [
      'Invite a storyteller and discuss privacy.', 'Agree which memories can be recorded.',
      'Put the events in order with a relative.', 'Check a disputed name against a caption.',
      'Remove a private passage at the speaker’s request.', 'Return a copy and archive the approved version.',
    ],
  },
  {
    name: 'Community events', focus: /festival|celebrat|event|music|concert|sega|sport|game|invite|wedding|birthday|dance|party|holiday/i,
    outcomes: [
      'Divali concert programme', 'Sega stage roster', 'Neighbourhood football cup', 'Children’s kite day',
      'Courtyard film screening', 'Ravann demonstration', 'Community garden fair', 'Poetry open mic',
      'Craft makers’ exhibition', 'Family games afternoon', 'School leavers’ celebration', 'Lantern making workshop',
      'Charity walk route', 'Youth theatre matinee', 'Intergenerational dance class', 'Beach sports day',
      'Library story circle', 'Local authors’ panel', 'Neighbourhood chess league', 'Volunteer thank-you supper',
    ],
    jobs: [
      'Ask the hosts who should receive invitations.', 'Check venue access and seating.',
      'Coordinate setup with the opening time.', 'Match volunteers to guest requests.',
      'Notify performers about a venue change.', 'Welcome the audience and credit the organisers.',
    ],
  },
  {
    name: 'Visitor guidance', focus: /tour|visit|welcome|hotel|guest|greet|travel|direction|place|help|question|stay|map|trip/i,
    outcomes: [
      'First morning orientation', 'Street food walking map', 'Tea country day trip', 'Rainy day museum guide',
      'Family beach itinerary', 'Accessible town circuit', 'Budget shopping guide', 'Harbour arrival desk',
      'Guesthouse welcome book', 'Public transport primer', 'Quiet garden tour', 'Weekend craft route',
      'Student host matching', 'Local greetings pocket guide', 'Vegetarian dining directory', 'Hilltop photo walk',
      'Lost luggage support', 'Village homestay calendar', 'Evening music listings', 'Departure day checklist',
    ],
    jobs: [
      'Find out what the visitors want to do.', 'Check opening times and transport limits.',
      'Offer an alternative within the group budget.', 'Walk through a map with the guide.',
      'Rearrange a booking after a late arrival.', 'Leave the revised guide with the welcome desk.',
    ],
  },
]
