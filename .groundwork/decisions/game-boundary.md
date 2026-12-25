# Local game state and rendering

Accepted. Gameplay must resume deterministically on mobile without a network service. Core owns versioned per-profile saves and rule enforcement. Pure campaign transitions use the saved seed, progress and local practice packs. Canvas owns frame updates. React subscribes to snapshots and handles accessible controls. This limits rerenders and keeps live input separate from saved progress. Local saves do not sync across devices. Activity counters report engagement and never unlock content.
