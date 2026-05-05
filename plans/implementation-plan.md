## 📋 Implementation Plan

- [ ] Implement multi-CSV support for single deck
  - [x] Analyzed `scripts/import-csv.ts` - current implementation handles single file only
  - [x] Added `--files` argument to accept multiple CSV file paths
  - [x] Modified parsing logic to process multiple files sequentially
  - [x] Updated database import to associate all CSV data with single deck
  - [x] Verified schema compatibility for multi-CSV storage

- [ ] Fix difficulty rating keyboard input issue
  - [x] Inspected `src/app/play/play-client.tsx` - key event handlers exist but missing shift+3 logic
  - [x] Debugged shift+3 key combination handling in browser
  - [x] Tested Chrome-specific keyboard event behavior
  - [x] Implemented fallback for missing shift+3 input

- [ ] Modify spaced repetition algorithm
  - [x] Reviewed `src/lib/spaced-repetition.ts` - current formula uses difficulty in interval calculation
  - [x] Adjusted difficulty-weighted interval formula for priority ordering
  - [x] Updated `UserCard` model to track difficulty ratings
  - [x] Implemented priority queue for card ordering

- [ ] Enhance gameplay UX
  - [x] Added visual feedback for difficulty ratings
  - [x] Improved card transition animations
  - [x] Implemented progress tracking indicators
  - [x] Added card statistics overlay
  - [x] Optimized card spacing for mobile devices