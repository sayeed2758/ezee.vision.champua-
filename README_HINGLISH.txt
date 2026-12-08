EZEE VISION CHAMPUA — WEBSITE STARTER
====================================

Aapka premium, mobile-first coaching / learning website ready hai.
Design reference: cream paper + grid background, dark/gold branding,
hero audio button, About section aur free Resources library.

1) WEBSITE KO OPEN KAISE KAREIN
------------------------------
- ZIP extract karein.
- index.html ko browser mein open karein.
- Mobile par test karne ke liye folder ko Spck Editor mein open karke Preview karein.
- Hosting ke liye poora folder GitHub Pages ya Vercel par deploy karein.

2) APNA INTRO AUDIO CONNECT KAREIN
---------------------------------
- Apni recorded introduction audio ko MP3 format mein rakhein.
- File ka naam EXACT ye rakhein: intro.mp3
- Is folder mein copy karein: assets/audio/intro.mp3
- Bas. Hero section ka yellow speaker button isi file ko play karega.
- Agar alag filename rakhna ho to js/config.js mein introAudio path change karein.

3) MOST IMPORTANT QUESTIONS PDF UPLOAD KAISE KAREIN
--------------------------------------------------
Is starter version mein public website static hai; isliye upload server/admin panel
se nahi hota. Aap PDF ko project folder mein add karke resource list mein register
karenge. Students ko resource free mein dikhega aur PDF open/download kar sakenge.

STEP A — PDF copy karein:
assets/resources/ ke andar apni PDF file paste karein.
Example filename: class-9-history-chapter-1-miq.pdf

STEP B — js/resources.js open karein. EV_RESOURCES array ke andar is format ka
object paste karke apni details bhar dein:

window.EV_RESOURCES = [
  {
    id: "class-9-history-chapter-1-miq",
    title: "Most Important Questions",
    className: "Class 9",
    subject: "Social Science",
    chapter: "Chapter 1 — Aapke Chapter Ka Naam",
    type: "Most Important Questions",
    description: "Chapter-wise important questions with answers.",
    file: "assets/resources/class-9-history-chapter-1-miq.pdf",
    featured: true
  }
];

- Ek se zyada PDFs ke liye array mein objects ko comma se separate karein.
- file path aur actual PDF filename bilkul same hona chahiye.
- Website par class filters aur search automatically ban jayenge.
- File ko folder mein add karna aur resources.js mein entry dalna dono zaroori hain.

4) WHATSAPP / TELEGRAM LINKS
----------------------------
js/config.js mein ye fields update karein:

socialLinks: {
  whatsapp: "https://wa.me/91XXXXXXXXXX",
  telegram: "https://t.me/YOUR_CHANNEL"
}

Apne real number/channel se placeholders replace karein. Blank chhodenge to icons
website par hide rahenge.

5) BRANDING / DESIGN FILES
--------------------------
- Logo: assets/ev-logo.png (aapka diya hua logo)
- Main page: index.html
- Styling: css/styles.css
- Website behaviour: js/app.js
- Website settings: js/config.js
- Free PDF listing: js/resources.js
- Audio folder: assets/audio/
- PDF folder: assets/resources/

IMPORTANT NOTE
--------------
Ye ZIP front-end website hai, backend admin-upload system nahi. Static hosting par
PDFs website ke project ke saath deploy hoti hain. Agar baad mein aapko phone se
login karke admin panel mein PDF upload karna ho aur bina code edit kiye publish
karna ho, to uske liye separate database/storage backend add karna padega.
