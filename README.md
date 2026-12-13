# 💰 Voice Expense Tracker (PWA)

A smart, offline-first **Voice Expense & Income Tracker** web application that allows users to record their daily expenses and income effortlessly using voice commands in both **Telugu** and **English**. Built as a Progressive Web App (PWA), it can be installed directly onto a mobile home screen and works seamlessly offline.

🔗 **Live Demo:** [https://github.io](https://github.io)

---

## ✨ Key Features

* 🎙️ **Bilingual Voice Input (Telugu + English):** Speak naturally without switching languages (e.g., *"బిర్యానీ 100"* or *"shopping 500"*). The app automatically extracts the item name and amount.
* 📴 **100% Offline Support (PWA):** Powered by Service Workers and `LocalStorage`, all transactions stay safely on the user's device and the app opens even without an internet connection.
* 📂 **Outgoing & Incoming Folders:** Separate tabs to organize money spent (**Outgoing**) and money received (**Incoming**) with automatic date and timestamp (`DD/MM/YYYY HH:MM`).
* 🧮 **Real-Time Auto Calculator:** Automatically calculates total Incoming, total Outgoing, and Remaining Balance.
* 📅 **Month & Year Filter + Yearly Summary:** View transactions for any specific month or select **"All Months"** to compare month-by-month totals across an entire year.
* ✏️ **Quick Edit, Delete & Manual Input:** Easily edit or delete any recorded entry, or use quick text typing alongside voice input.

---

## 🛠️ Tech Stack Used

* **Frontend:** HTML5, CSS3 (Responsive Mobile-First UI)
* **Logic & Parsing:** Vanilla JavaScript (ES6+), Regex Text Parsing
* **Voice Recognition:** Web Speech API (`te-IN` for Telugu & Indian English)
* **Storage & Offline:** Browser `LocalStorage`, Service Workers (`sw.js`), Web App Manifest (`manifest.json`)
* **Deployment:** GitHub Pages

---

## 📱 How to Install on Mobile

1. Open the [Live Demo Link](https://github.io) in **Google Chrome** on your phone.
2. Tap the **three dots (⋮)** in the top-right corner.
3. Select **"Add to Home screen"** or **"Install and create shortcut"**.
4. Open **My Tracker** from your home screen and allow microphone permissions when prompted.

---

## 👩‍💻 Author

**Umasri Poddoku**  
*GitHub:* [@umasripoddoku](https://github.com)
