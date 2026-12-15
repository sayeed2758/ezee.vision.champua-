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

3) GOOGLE DRIVE PAR VISTAAR MIQ AUR SHORT NOTES UPLOAD KAISE KAREIN
---------------------------------------------------------------------
Website ab Google Drive se PDFs automatically read karti hai. Har PDF ke liye
js/resources.js mein entry add karne ki zaroorat nahi hai.

EXISTING VISTAAR MIQ PDFs:
- Existing arrangement bilkul same rakhein.
- MIQ PDFs ko subject folder ke andar direct upload karein.

SHORT NOTES PDFs:
- Google Drive kholo aur required class folder kholo.
- Subject folder kholo, jaise Class 9 > Social Science.
- Subject folder ke andar ek naya folder EXACT naam se banao: Short Notes
- Apne short-notes PDFs isi Short Notes folder ke andar upload karo.
- Website par us subject ke Materials page mein SHORT NOTES tab automatically
  dikhayega. Student PDF ko wahin se open kar sakenge.

EXAMPLE DRIVE STRUCTURE:
Google Drive Root/
  Class 9/
    Social Science/
      Resistance and Resilience MIQ.pdf      (existing VISTAAR MIQ)
      Life on Earth MIQ.pdf                  (existing VISTAAR MIQ)
      Short Notes/
        Resistance and Resilience Short Notes.pdf
        Life on Earth Short Notes.pdf

YEHI STRUCTURE Class 6, 7, 8 aur 10 ke Mathematics, Science aur Social Science
folders mein bhi use kar sakte hain. Folder name "Short Notes" rakhein. Existing
MIQ files ko move ya rename karne ki zaroorat nahi hai.

WATERMARK:
- Website PDF reader har PDF page par repeated diagonal EZEE VISION CHAMPUA
  watermark ke saath centre mein bada, bold watermark bhi dikhata hai.
- Ye reader overlay hai; original Google Drive PDF file ko modify nahi karta.
- Free PDF download ke liye login/password nahi chahiye. Download se pehle Name,
  10-digit mobile aur full address mandatory hain.
- Details Cloudflare KV mein 365 days store hoti hain; PDF par name + mobile + date
  ka permanent watermark lagta hai. Iske liye Worker mein DOWNLOAD_LEADS KV binding
  zaroori hai. Full setup STUDENT_LOGIN_SETUP_HINGLISH.txt mein hai.

4) WHATSAPP / TELEGRAM LINKS
----------------------------
js/config.js mein ye fields update karein:

socialLinks: {
  whatsapp: "https://wa.me/91XXXXXXXXXX",
  telegram: "https://t.me/YOUR_CHANNEL"
}

Apne real number/channel se placeholders replace karein. Blank chhodenge to icons
website par hide rahenge.

5) BRANDING / WEBSITE SETTINGS
------------------------------
- Logo: assets/ev-logo.png
- Main page: index.html
- Main styling: css/styles.css
- Library + PDF reader styling: css/portal.css
- Website behaviour: js/app.js
- Library / PDF reader behaviour: js/portal.js
- Website settings + Google Drive connection: js/config.js
- Legacy manual resource list: js/resources.js (automatic Drive library ke liye empty reh sakti hai)
- Audio folder: assets/audio/

GOOGLE DRIVE CONNECTION
-----------------------
- js/config.js mein pdfBackendUrl aur driveRootFolderId already configured hone chahiye.
- Google Drive root ke andar Class 6, Class 7, Class 8, Class 9 aur Class 10 folders rakhein.
- Har Class ke andar Mathematics, Science aur Social Science subject folders rakhein.
- Subject folder ke direct PDFs VISTAAR MIQ tab mein aayenge.
- Subject folder ke andar "Short Notes" naam ka child folder banayein; uske PDFs Short Notes tab mein aayenge.
- Detailed steps ke liye SHORT_NOTES_UPLOAD_GUIDE_HINGLISH.txt dekhein.

WATERMARK NOTE
--------------
PDF reader har page par repeated diagonal + large bold centre EZEE VISION CHAMPUA
watermark overlay dikhata hai. Downloaded PDF par server-side name + mobile + date
watermark embed hota hai. Public download ke liye Cloudflare Worker mein DOWNLOAD_LEADS
KV namespace bind karna mandatory hai; setup guide dekhein.
