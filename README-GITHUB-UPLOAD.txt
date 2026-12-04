==========================================================
 LMAO GAMING — GitHub Pages আপলোড গাইড (বাংলা)
==========================================================

এই ফোল্ডার / lmao-gaming-website.zip-এর ফাইলগুলো দিয়ে সহজেই
আপনার https://alifmetabrizit-coder.github.io/lmao-gaming/
সাইটটি আপডেট করতে পারবেন:

ধাপ ১ — ZIP ডাউনলোড ও আনজিপ করুন
----------------------------------------------------------
1. AI Studio থেকে lmao-gaming-website.zip ফাইলটি ডাউনলোড করুন
   (অথবা পুরো প্রজেক্ট ডাউনলোড করে আনজিপ করুন)।
2. কম্পিউটার বা ফোনে ফাইলটি Extract / Unzip করুন।

ধাপ ২ — GitHub-এ আপলোড করুন
----------------------------------------------------------
1. যান: https://github.com/alifmetabrizit-coder/lmao-gaming
2. "Add file" → "Upload files" ক্লিক করুন।
3. আনজিপ করা সব ফাইল (index.html, style.css, script.js,
   firebase-config.js, firebase-cloud.js,
   firebase-applet-config.json, manifest.json, sw.js,
   build.mjs, package.json, icons ফোল্ডার) ড্র্যাগ করে ছাড়ুন।
4. নিচে "Commit changes" বাটনে ক্লিক করুন।

দ্রষ্টব্য (GitHub Actions অটো-ডিপ্লয়):
- রেপোজিটরির Settings → Pages → Source অপশনে
  "GitHub Actions" সিলেক্ট করা থাকলে প্রতিটি পুশের পর
  .github/workflows/deploy.yml স্বয়ংক্রিয়ভাবে সাইট
  লাইভ করে দেবে।
- ব্রাউজার থেকে ড্র্যাগ করার সময় অনেক সময় লুকানো
  ".github" ফোল্ডার আপলোড হয় না—তাই রেপোতে .github/workflows/deploy.yml
  না থাকলে "Add file" → "Create new file" দিয়ে
  ".github/workflows/deploy.yml" নাম লিখে ফাইলটি যোগ করে নিন।

ধাপ ৩ — Google Login এর জন্য ডোমেইন যোগ করুন
----------------------------------------------------------
1. যান: https://console.firebase.google.com
2. প্রজেক্ট "gen-lang-client-0256213594" খুলুন।
3. Build → Authentication → Settings → Authorized domains
4. "Add domain" ক্লিক করে লিখুন:
   alifmetabrizit-coder.github.io
5. Save করুন। এরপর আপনার GitHub Pages লিংকেও Google লগইন
   এবং ক্লাউড সেভ ১০০% কাজ করবে!
==========================================================
