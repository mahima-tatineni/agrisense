# Multi-Language Typewriter Animation 🌍

## Overview

The landing page now cycles through 3 languages with typewriter animation:
- **English** → **Telugu** → **Hindi** → **English** (repeats)

Only "AgriSense" and the tagline animate - "Welcome to" stays static!

---

## Animation Sequence

### Language 1: English
```
┌─────────────────────────────────┐
│                                 │
│                                 │
│  Welcome to AgriSense|          │ ← Types out
│  Your AI-powered farming        │ ← Types out
│  assistant                      │
│                                 │
│  ┌─────────────────────────┐   │
│  │     Get Started         │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘

Typing: A → Ag → Agr → Agri → AgriS → AgriSe → AgriSen → AgriSens → AgriSense
Pause: 2 seconds
Deleting: AgriSens → AgriSen → ... → A → (empty)
```

### Language 2: Telugu
```
┌─────────────────────────────────┐
│                                 │
│                                 │
│  Welcome to అగ్రిసెన్స్|          │ ← Types out
│  మీ AI-ఆధారిత వ్యవసాయ           │ ← Types out
│  సహాయకుడు                       │
│                                 │
│  ┌─────────────────────────┐   │
│  │     Get Started         │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘

Typing: అ → అగ్ → అగ్రి → ... → అగ్రిసెన్స్
Pause: 2 seconds
Deleting: అగ్రిసెన్స → ... → (empty)
```

### Language 3: Hindi
```
┌─────────────────────────────────┐
│                                 │
│                                 │
│  Welcome to एग्रीसेंस|           │ ← Types out
│  आपका AI-संचालित कृषि            │ ← Types out
│  सहायक                          │
│                                 │
│  ┌─────────────────────────┐   │
│  │     Get Started         │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘

Typing: ए → एग् → एग्री → ... → एग्रीसेंस
Pause: 2 seconds
Deleting: एग्रीसेंस → ... → (empty)
Then cycles back to English
```

---

## Content in Each Language

### English
- **Name:** AgriSense
- **Tagline:** Your AI-powered farming assistant

### Telugu (తెలుగు)
- **Name:** అగ్రిసెన్స్
- **Tagline:** మీ AI-ఆధారిత వ్యవసాయ సహాయకుడు

### Hindi (हिंदी)
- **Name:** एग्रीसेंस
- **Tagline:** आपका AI-संचालित कृषि सहायक

---

## Animation Timing

### Typing Phase
- **Speed:** 150ms per character
- **Direction:** Left to right
- **Cursor:** Blinks while typing

### Pause Phase
- **Duration:** 2000ms (2 seconds)
- **Purpose:** Let user read the text
- **Cursor:** Continues blinking

### Deleting Phase
- **Speed:** 50ms per character (faster than typing)
- **Direction:** Right to left
- **Cursor:** Blinks while deleting

### Cycle
```
Type English (1.5s) → Pause (2s) → Delete (0.5s) →
Type Telugu (1.5s) → Pause (2s) → Delete (0.5s) →
Type Hindi (1.5s) → Pause (2s) → Delete (0.5s) →
[Repeat]
```

---

## Static vs Animated Elements

### Static (Never Changes)
✅ "Welcome to " - Always in English
✅ "Get Started" button - Always in English
✅ Background image
✅ Layout and positioning

### Animated (Changes with Language)
🔄 "AgriSense" / "అగ్రిసెన్స్" / "एग्रीसेंस"
🔄 Tagline text
🔄 Blinking cursor

---

## Visual Timeline

```
0s      Welcome to |
0.15s   Welcome to A|
0.30s   Welcome to Ag|
0.45s   Welcome to Agr|
0.60s   Welcome to Agri|
0.75s   Welcome to AgriS|
0.90s   Welcome to AgriSe|
1.05s   Welcome to AgriSen|
1.20s   Welcome to AgriSens|
1.35s   Welcome to AgriSense|
        Your AI-powered farming assistant
        
3.35s   [Pause - user reads]

3.35s   Welcome to AgriSens|
3.40s   Welcome to AgriSen|
3.45s   Welcome to AgriSe|
...
4.00s   Welcome to |

4.00s   Welcome to అ|
4.15s   Welcome to అగ్|
...
5.50s   Welcome to అగ్రిసెన్స్|
        మీ AI-ఆధారిత వ్యవసాయ సహాయకుడు

7.50s   [Pause - user reads]

7.50s   [Delete Telugu]
8.00s   Welcome to |

8.00s   Welcome to ए|
8.15s   Welcome to एग्|
...
9.50s   Welcome to एग्रीसेंस|
        आपका AI-संचालित कृषि सहायक

11.50s  [Pause - user reads]

11.50s  [Delete Hindi]
12.00s  [Cycle back to English]
```

---

## Technical Details

### State Management
```typescript
languages = [
  { name: 'AgriSense', tagline: 'Your AI-powered...' },
  { name: 'అగ్రిసెన్స్', tagline: 'మీ AI-ఆధారిత...' },
  { name: 'एग्रीसेंस', tagline: 'आपका AI-संचालित...' }
]

currentLangIndex: 0 → 1 → 2 → 0 (cycles)
isDeleting: false (typing) / true (deleting)
displayedText: Current visible text
displayedTagline: Current visible tagline
showCursor: true/false (blinks every 500ms)
```

### Animation Logic
1. **Type** characters one by one (150ms each)
2. **Pause** when complete (2000ms)
3. **Delete** characters one by one (50ms each)
4. **Switch** to next language
5. **Repeat** infinitely

---

## Styling

### "Welcome to" (Static)
```typescript
fontSize: 28px
fontWeight: '400' (regular)
color: white
letterSpacing: 0.5
```

### Name (Animated)
```typescript
fontSize: 28px
fontWeight: '300' (thin)
fontStyle: 'italic'
color: white
letterSpacing: 1
```

### Tagline (Animated)
```typescript
fontSize: 16px
fontStyle: 'italic'
color: white
opacity: 0.9
textAlign: center
```

### Cursor
```typescript
fontSize: 28px
fontWeight: '300'
color: white
blinks: every 500ms
```

---

## User Experience

### Benefits
✅ **Multilingual** - Welcomes users in 3 languages
✅ **Engaging** - Typewriter effect catches attention
✅ **Inclusive** - Shows support for regional languages
✅ **Professional** - Smooth animations
✅ **Clear** - Static "Welcome to" provides context

### Flow
1. User opens app
2. Sees "Welcome to" immediately
3. Watches "AgriSense" type out
4. Reads tagline
5. Sees it delete and switch to Telugu
6. Realizes app supports multiple languages
7. Feels welcomed and clicks "Get Started"

---

## Result

A dynamic, multilingual landing page that:
- ✅ Cycles through English, Telugu, and Hindi
- ✅ Only animates the name and tagline
- ✅ Keeps "Welcome to" static for clarity
- ✅ Shows inclusive language support
- ✅ Creates engaging first impression

**Perfect for an Indian farming app!** 🇮🇳 🌾
