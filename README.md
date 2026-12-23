# Minds by SITH v2 (React + TypeScript + Vite + Tailwind + SQL)

මේක **Minds by SITH** එකේ අලුත්, වේගවත් **multi-file React + TypeScript + Vite + Tailwind CSS** version එක. ඔයාගේ දැනට තියෙන **Supabase** (`ewnlknnqnfqmswdgwadz.supabase.co`), **Cloudinary** (`etfwkvox` / `sith_minds`), හැම room එකක්ම, post එකක්ම, Google users ලාම කිසිම වෙනසක් නැතුව වැඩ කරනවා.

## GitHub Pages වලට deploy කරන විදිය (Free!)
1. මේ `minds-by-sith-pro.zip` එක **Extract** කරන්න.
2. GitHub repo (`SITH-Minds`) එකට (හෝ අලුත් repo එකකට) ඇතුළේ තියෙන files ඔක්කොම (`.github/workflows/deploy.yml` එකත් එක්ක) **upload / push** කරන්න.
3. GitHub repo එකේ **Settings → Pages → Build and deployment → Source** එක **`GitHub Actions`** කියලා තෝරන්න.
4. විනාඩි 1–2කින් GitHub එක automatically `npm install && npm run build` කරලා **`https://www.subagentlab.com/`** එකට publish කරනවා!

## තියෙන Features
- **Auto Personal Room** (Google login වුණාම නම & HD profile photo එකෙන්; කලින් room තියෙන අයට duplicate නොවේ)
- **Edit Room** (නම, description, profile photo, cover photo upload via Cloudinary)
- **`+` Composer default = Your Room** (`Minds (Anonymous)` button එක එහා පැත්තේ)
- **Minds icon = Bulb**, **fixed SVG tab favicon**
- **Parallel Supabase loading**, **lazy images**, **Cloudinary video poster thumbnails**
- **WhatsApp / forwarded share-link tracking (`?post=...&ref=...`)**
- **Comment photos, GIFs/memes, ≤60s videos + Report button**
