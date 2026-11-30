/**
 * Localized Assistant Reply Messages for VoiceOK
 * Supports all 10 Indian regional languages & Romanized dialects:
 *   - en: Indian English
 *   - hi: Hindi (हिन्दी)
 *   - hinglish: Hinglish (Hindi in Roman script)
 *   - te: Telugu (తెలుగు)
 *   - tenglish: English-Telugu (Telugu in Roman script)
 *   - ta: Tamil (தமிழ்)
 *   - tanglish: English-Tamil (Tamil in Roman script)
 *   - kn: Kannada (ಕನ್ನಡ)
 *   - kanglish: English-Kannada (Kannada in Roman script)
 *   - mr: Marathi (मराठी)
 */

export const ASSISTANT_REPLIES = {
  en: {
    cameraError: 'Camera permission was denied or camera is unavailable.',
    cameraCaptured: 'Photo captured successfully.',
    cameraClosed: 'Camera closed.',
    settingsClosed: 'Settings closed.',
    photoProcessError: 'Encountered an issue processing the photo.',
    photoReady: 'Photo is ready. If you have questions about the photo, please ask.',
    photoShareReady: (recipient) => `Ready to share photo with ${recipient}.`,
    wakeGreeting: (name) => `Yes, I am ${name}. How can I help you today?`,
    repeatPrompt: 'Please ask your question, I am here to help.',
    paymentCancelled: 'Payment has been cancelled.',
    paymentReady: 'Great, your payment button is ready.',
    contactPhoneMissing: (name) => `${name}'s phone number is not in saved contacts. Please provide the phone number.`,
    confirmPayment: (name, phoneOrUpi, amount) => `Send ₹${amount} to ${name} (${phoneOrUpi}). Yes or No?`,
    selectValidContactOrCancel: 'Please choose a valid name or say "Cancel".',
    phoneSavedNowPay: (label, phone, amount) => `${label}'s phone number ${phone} is saved. Now send ₹${amount}. Yes or No?`,
    enterValidPhone: 'Please speak or enter a valid 10-digit phone number.',
    phoneSaved: (label, phone) => `Saved: ${label}'s phone number ${phone} is in contacts.`,
    notUnderstood: "I didn't quite understand that. Please speak again.",
    chooseContact: (n1, n2) => `${n1} or ${n2}?`,
    whatsappReady: (name, phone) => `WhatsApp link is ready for ${name} (${phone}).`,
    youtubeReady: (dest) => `${dest} link is ready.`,
    searchNoInfo: 'No information could be found for this right now.',
    shoppingReady: 'Product deals comparison is ready.',
    grocerySearched: (provider, item) => `Searched ${item} on ${provider}.`,
    movieReady: 'Movie showtimes search link is ready.',
    medicineReminderSet: 'Medicine reminder set for 10 seconds.',
    didYouTakeMedicine: 'Did you take your medicine?',
    welcomeDashboard: (name) => `Welcome ${name}! Dashboard is open.`,
  },

  hi: {
    cameraError: 'कैमरा अनुमति अस्वीकृत या कैमरा उपलब्ध नहीं है।',
    cameraCaptured: 'फ़ोटो ले ली गई है।',
    cameraClosed: 'कैमरा बंद कर दिया गया।',
    settingsClosed: 'सेटिंग्स बंद कर दी गई।',
    photoProcessError: 'फ़ोटो प्रोसेस करने में समस्या आई।',
    photoReady: 'फ़ोटो तैयार है। अगर इसके बारे में कुछ पूछना है, तो बोलें।',
    photoShareReady: (recipient) => `फ़ोटो ${recipient} को भेजने के लिए लिंक तैयार है।`,
    wakeGreeting: (name) => `हाँ, मैं ${name} हूँ। बोलिए, मैं क्या मदद करूँ?`,
    repeatPrompt: 'कृपया अपना सवाल पूछें, मैं मदद करूँगा।',
    paymentCancelled: 'भुगतान रद्द कर दिया गया है।',
    paymentReady: 'बढ़िया, पेमेंट बटन तैयार है।',
    contactPhoneMissing: (name) => `${name} का फ़ोन नंबर संपर्कों में नहीं है। कृपया फ़ोन नंबर बताएं।`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) को ₹${amount} भेजना है। हाँ या ना बोलें?`,
    selectValidContactOrCancel: 'कृपया सही नाम चुनें या "रद्द करें" बोलें।',
    phoneSavedNowPay: (label, phone, amount) => `${label} का नंबर ${phone} सेव हो गया। अब ₹${amount} भेजना है। हाँ या ना बोलें?`,
    enterValidPhone: 'कृपया सही 10-अंकों का फ़ोन नंबर बोलें या लिखें।',
    phoneSaved: (label, phone) => `सेव कर लिया: ${label} का फ़ोन नंबर ${phone} मेमोरी में है।`,
    notUnderstood: 'मुझे समझ नहीं आया, कृपया दोबारा बोलें।',
    chooseContact: (n1, n2) => `${n1} या ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) के लिए व्हाट्सएप लिंक तैयार है।`,
    youtubeReady: (dest) => `${dest} लिंक तैयार है।`,
    searchNoInfo: 'इसके बारे में अभी जानकारी नहीं मिल पाई।',
    shoppingReady: 'उत्पाद सौदों की तुलना तैयार है।',
    grocerySearched: (provider, item) => `${provider} पर ${item} खोज दिया गया है।`,
    movieReady: 'मूवी शो के समय की सर्च लिंक तैयार है।',
    medicineReminderSet: 'दवाई का रिमाइंडर 10 सेकंड के लिए सेट कर दिया गया है।',
    didYouTakeMedicine: 'क्या आपने दवाई ले ली?',
    welcomeDashboard: (name) => `स्वागत है ${name}! डैशबोर्ड खुल गया है।`,
  },

  hinglish: {
    cameraError: 'Camera permission denied ya camera uplabdh nahi hai.',
    cameraCaptured: 'Photo capture kar li gayi hai.',
    cameraClosed: 'Camera band kar diya.',
    settingsClosed: 'Settings band kar diya.',
    photoProcessError: 'Photo process karne mein dikkat aayi.',
    photoReady: 'Photo taiyaar hai. Agar photo ke baare mein kuch poochna hai, toh bolein.',
    photoShareReady: (recipient) => `Theek hai, photo ${recipient} ko bhejne ke liye options taiyaar hain.`,
    wakeGreeting: (name) => `Haan, main ${name} hoon. Boliye kya madad karoon?`,
    repeatPrompt: 'Kripya apna sawal bolein, main madad karunga.',
    paymentCancelled: 'Payment cancel kar diya gaya.',
    paymentReady: 'Theek hai, payment button taiyaar hai.',
    contactPhoneMissing: (name) => `${name} ka phone number memory mein nahi hai. Kripya phone number batayein.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) ko ₹${amount} bhejna hai. Haan ya Nahi?`,
    selectValidContactOrCancel: 'Kripya sahi naam chunein ya "Cancel" bolein.',
    phoneSavedNowPay: (label, phone, amount) => `${label} ka number ${phone} memory mein save ho gaya. Ab ₹${amount} bhejna hai. Haan ya Nahi?`,
    enterValidPhone: 'Kripya sahi phone number bolein ya likhein.',
    phoneSaved: (label, phone) => `Save kar liya: ${label} ka phone number ${phone} memory mein hai.`,
    notUnderstood: 'Mujhe samajh nahi aaya, dobara boliye.',
    chooseContact: (n1, n2) => `${n1} ya ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) ke liye WhatsApp link taiyaar hai.`,
    youtubeReady: (dest) => `${dest} link taiyaar hai.`,
    searchNoInfo: 'Iske baare mein abhi jaankari nahi mil paayi.',
    shoppingReady: 'Product deals compare kar diye hain.',
    grocerySearched: (provider, item) => `${provider} par ${item} search kar diya hai.`,
    movieReady: 'Movie showtimes search link taiyaar hai.',
    medicineReminderSet: 'Dawai ka reminder 10 second ke liye set kar diya hai.',
    didYouTakeMedicine: 'Kya aapne dawai li?',
    welcomeDashboard: (name) => `Swagat hai ${name}! Dashboard khul gaya.`,
  },

  te: {
    cameraError: 'కెమెరా అనుమతి నిరాకరించబడింది లేదా కెమెరా అందుబాటులో లేదు.',
    cameraCaptured: 'ఫోటో తీయబడింది.',
    cameraClosed: 'కెమెరా మూసివేయబడింది.',
    settingsClosed: 'సెట్టింగ్స్ మూసివేయబడ్డాయి.',
    photoProcessError: 'ఫోటో ప్రాసెస్ చేయడంలో సమస్య వచ్చింది.',
    photoReady: 'ఫోటో సిద్ధంగా ఉంది. దీని గురించి ఏదైనా అడగాలనుకుంటే మాట్లాడండి.',
    photoShareReady: (recipient) => `ఫోటో ${recipient} కి పంపించడానికి లింక్ సిద్ధంగా ఉంది.`,
    wakeGreeting: (name) => `అవును, నేను ${name}. చెప్పండి, నేను మీకు ఎలా సహాయపడగలను?`,
    repeatPrompt: 'దయచేసి మీ ప్రశ్న అడగండి, నేను సహాయం చేస్తాను.',
    paymentCancelled: 'చెల్లింపు రద్దు చేయబడింది.',
    paymentReady: 'సరే, పేమెంట్ బటన్ సిద్ధంగా ఉంది.',
    contactPhoneMissing: (name) => `${name} ఫోన్ నంబర్ కాంటాక్ట్స్‌లో లేదు. దయచేసి ఫోన్ నంబర్ చెప్పండి.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) కి ₹${amount} పంపించాలా? అవును లేదా కాదు అని చెప్పండి.`,
    selectValidContactOrCancel: 'దయచేసి సరైన పేరు ఎంచుకోండి లేదా "రద్దు" చెప్పండి.',
    phoneSavedNowPay: (label, phone, amount) => `${label} నంబర్ ${phone} సేవ్ చేయబడింది. ఇప్పుడు ₹${amount} పంపించాలా? అవును లేదా కాదు అని చెప్పండి.`,
    enterValidPhone: 'దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ చెప్పండి లేదా టైప్ చేయండి.',
    phoneSaved: (label, phone) => `సేవ్ చేయబడింది: ${label} ఫోన్ నంబర్ ${phone} మెమరీలో ఉంది.`,
    notUnderstood: 'నాకు అర్థం కాలేదు, దయచేసి మళ్లీ చెప్పండి.',
    chooseContact: (n1, n2) => `${n1} లేదా ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) కోసం వాట్సాప్ లింక్ సిద్ధంగా ఉంది.`,
    youtubeReady: (dest) => `${dest} లింక్ సిద్ధంగా ఉంది.`,
    searchNoInfo: 'దీని గురించి ప్రస్తుతానికి సమాచారం లభించలేదు.',
    shoppingReady: 'ఉత్పత్తి డీల్స్ పోలిక సిద్ధంగా ఉంది.',
    grocerySearched: (provider, item) => `${provider} లో ${item} సెర్చ్ చేయడం జరిగింది.`,
    movieReady: 'సినిమా షో సమయాల లింక్ సిద్ధంగా ఉంది.',
    medicineReminderSet: 'మందుల రిమైండర్ 10 సెకన్లకు సెట్ చేయబడింది.',
    didYouTakeMedicine: 'మీరు మందులు వేసుకున్నారా?',
    welcomeDashboard: (name) => `స్వాగతం ${name}! డాష్‌బోర్డ్ తెరవబడింది.`,
  },

  tenglish: {
    cameraError: 'Camera permission denied leda camera available ga ledu.',
    cameraCaptured: 'Photo capture chesam.',
    cameraClosed: 'Camera close chesam.',
    settingsClosed: 'Settings close chesam.',
    photoProcessError: 'Photo process cheyadam lo problem vachindi.',
    photoReady: 'Photo ready ga undi. Deeni gurinchi edaina adagalanukunte cheppandi.',
    photoShareReady: (recipient) => `Photo ${recipient} ki pampadaniki options ready ga unnay.`,
    wakeGreeting: (name) => `Avunu, nenu ${name}. Cheppandi, nenu meeku ela sahayapadagalanu?`,
    repeatPrompt: 'Dayachesi mee question adagandi, nenu help chestanu.',
    paymentCancelled: 'Payment cancel cheyabadindi.',
    paymentReady: 'Sare, payment button ready ga undi.',
    contactPhoneMissing: (name) => `${name} phone number contacts lo ledu. Dayachesi phone number cheppandi.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) ki ₹${amount} pampinchala? Avunu leda Kaadu ani cheppandi.`,
    selectValidContactOrCancel: 'Dayachesi correct name select cheyandi leda Cancel cheppandi.',
    phoneSavedNowPay: (label, phone, amount) => `${label} number ${phone} save ayyindi. Ippudu ₹${amount} pampinchala? Avunu leda Kaadu?`,
    enterValidPhone: 'Dayachesi correct 10-digit phone number cheppandi leda type cheyandi.',
    phoneSaved: (label, phone) => `Save chesam: ${label} phone number ${phone} memory lo undi.`,
    notUnderstood: 'Naaku ardam kaaledu, dayachesi malli cheppandi.',
    chooseContact: (n1, n2) => `${n1} leda ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) kosam WhatsApp link ready ga undi.`,
    youtubeReady: (dest) => `${dest} link ready ga undi.`,
    searchNoInfo: 'Deeni gurinchi ipudu information dorakaledu.',
    shoppingReady: 'Product deals compare chesam.',
    grocerySearched: (provider, item) => `${provider} lo ${item} search chesam.`,
    movieReady: 'Movie showtimes search link ready ga undi.',
    medicineReminderSet: 'Medicine reminder 10 seconds ki set chesam.',
    didYouTakeMedicine: 'Meeru medicine vesukunnara?',
    welcomeDashboard: (name) => `Swagatham ${name}! Dashboard open ayyindi.`,
  },

  ta: {
    cameraError: 'கேமரா அனுமதி மறுக்கப்பட்டது அல்லது கேமரா கிடைக்கவில்லை.',
    cameraCaptured: 'புகைப்படம் எடுக்கப்பட்டது.',
    cameraClosed: 'கேமரா மூடப்பட்டது.',
    settingsClosed: 'அமைப்புகள் மூடப்பட்டன.',
    photoProcessError: 'புகைப்படத்தை செயலாக்குவதில் சிக்கல் ஏற்பட்டது.',
    photoReady: 'புகைப்படம் தயாராக உள்ளது. ஏதேனும் கேட்க விரும்பினால் பேசுங்கள்.',
    photoShareReady: (recipient) => `புகைப்படத்தை ${recipient}-க்கு அனுப்ப இணைப்புகள் தயாராக உள்ளன.`,
    wakeGreeting: (name) => `ஆம், நான் ${name}. சொல்லுங்கள், நான் உங்களுக்கு என்ன உதவ வேண்டும்?`,
    repeatPrompt: 'உங்கள் கேள்வியைக் கேளுங்கள், நான் உதவுகிறேன்.',
    paymentCancelled: 'பணம் செலுத்துதல் ரத்து செய்யப்பட்டது.',
    paymentReady: 'சரி, கட்டண பொத்தான் தயாராக உள்ளது.',
    contactPhoneMissing: (name) => `${name}-இன் தொலைபேசி எண் தொடர்புகளில் இல்லை. தயவுசெய்து எண்ணைச் சொல்லுங்கள்.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi})-க்கு ₹${amount} அனுப்ப வேண்டுமா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.`,
    selectValidContactOrCancel: 'தயவுசெய்து சரியான பெயரைத் தேர்ந்தெடுக்கவும் அல்லது "ரத்துசெய்" என்று சொல்லவும்.',
    phoneSavedNowPay: (label, phone, amount) => `${label}-இன் எண் ${phone} சேமிக்கப்பட்டது. இப்போது ₹${amount} அனுப்ப வேண்டுமா? ஆம் அல்லது இல்லை?`,
    enterValidPhone: 'தயவுசெய்து சரியான 10 இலக்க தொலைபேசி எண்ணைச் சொல்லுங்கள்.',
    phoneSaved: (label, phone) => `சேமிக்கப்பட்டது: ${label}-இன் எண் ${phone} நினைவகத்தில் உள்ளது.`,
    notUnderstood: 'எனக்கு புரியவில்லை, தயவுசெய்து மீண்டும் சொல்லுங்கள்.',
    chooseContact: (n1, n2) => `${n1} அல்லது ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone})-க்கான வாட்ஸ்அப் இணைப்பு தயாராக உள்ளது.`,
    youtubeReady: (dest) => `${dest} இணைப்பு தயாராக உள்ளது.`,
    searchNoInfo: 'இது குறித்து தற்போது தகவல் கிடைக்கவில்லை.',
    shoppingReady: 'பொருள் விலை ஒப்பீடு தயாராக உள்ளது.',
    grocerySearched: (provider, item) => `${provider}-இல் ${item} தேடப்பட்டது.`,
    movieReady: 'திரைப்படக் காட்சிகளின் தேடல் இணைப்பு தயாராக உள்ளது.',
    medicineReminderSet: 'மருந்து நினைவூட்டல் 10 வினாடிகளுக்கு அமைக்கப்பட்டுள்ளது.',
    didYouTakeMedicine: 'மருந்து சாப்பிட்டீர்களா?',
    welcomeDashboard: (name) => `நல்வரவு ${name}! டேஷ்போர்டு திறக்கப்பட்டது.`,
  },

  tanglish: {
    cameraError: 'Camera permission denied illana camera kedaikala.',
    cameraCaptured: 'Photo capture panniyachu.',
    cameraClosed: 'Camera close aachu.',
    settingsClosed: 'Settings close aachu.',
    photoProcessError: 'Photo process panradhula problem aachu.',
    photoReady: 'Photo ready-ah irukku. Idhula edhavadhu kekkanumna pesunga.',
    photoShareReady: (recipient) => `Photo-vai ${recipient}-kku anuppa ready-ah irukku.`,
    wakeGreeting: (name) => `Aam, naan ${name}. Sollunga, naan ungalukku enna udhava mudiyum?`,
    repeatPrompt: 'Unga kelvi kelunga, naan help panren.',
    paymentCancelled: 'Payment cancel panniyachu.',
    paymentReady: 'Seri, payment button ready-ah irukku.',
    contactPhoneMissing: (name) => `${name} phone number contacts-la illa. Thayavu seidhu number sollunga.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi})-kku ₹${amount} anuppalama? Aam illana Illai sollunga.`,
    selectValidContactOrCancel: 'Sariyana peyar select pannunga illana Cancel sollunga.',
    phoneSavedNowPay: (label, phone, amount) => `${label} number ${phone} save aachu. Ippo ₹${amount} anuppalama? Aam illana Illai?`,
    enterValidPhone: 'Thayavu seidhu sariyana 10-digit phone number sollunga.',
    phoneSaved: (label, phone) => `Save panniyachu: ${label} number ${phone} memory-la irukku.`,
    notUnderstood: 'Enakku purila, thayavu seidhu marupadiyum sollunga.',
    chooseContact: (n1, n2) => `${n1} illana ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone})-kku WhatsApp link ready-ah irukku.`,
    youtubeReady: (dest) => `${dest} link ready-ah irukku.`,
    searchNoInfo: 'Idhu pathi ippo thagaval kedaikala.',
    shoppingReady: 'Product deals compare panniyachu.',
    grocerySearched: (provider, item) => `${provider}-la ${item} search panniyachu.`,
    movieReady: 'Movie showtimes search link ready-ah irukku.',
    medicineReminderSet: 'Medicine reminder 10 seconds-kku set aagiduchu.',
    didYouTakeMedicine: 'Medicine saapteengala?',
    welcomeDashboard: (name) => `Vanakkam ${name}! Dashboard open aachu.`,
  },

  kn: {
    cameraError: 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ ಅಥವಾ ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ.',
    cameraCaptured: 'ಫೋಟೋ ತೆಗೆಯಲಾಗಿದೆ.',
    cameraClosed: 'ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಲಾಗಿದೆ.',
    settingsClosed: 'ಸೆಟ್ಟಿಂಗ್ಸ್ ಮುಚ್ಚಲಾಗಿದೆ.',
    photoProcessError: 'ಫೋಟೋ ಪ್ರಕ್ರಿಯೆಗೊಳಿಸುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ.',
    photoReady: 'ಫೋಟೋ ಸಿದ್ಧವಾಗಿದೆ. ಇದರ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಬೇಕಿದ್ದರೆ ಮಾತನಾಡಿ.',
    photoShareReady: (recipient) => `ಫೋಟೋವನ್ನು ${recipient} ಅವರಿಗೆ ಕಳುಹಿಸಲು ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ.`,
    wakeGreeting: (name) => `ಹೌದು, ನಾನು ${name}. ಹೇಳಿ, ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?`,
    repeatPrompt: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕೇಳಿ, ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.',
    paymentCancelled: 'ಪಾವತಿಯನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.',
    paymentReady: 'ಸರಿ, ಪಾವತಿ ಬಟನ್ ಸಿದ್ಧವಾಗಿದೆ.',
    contactPhoneMissing: (name) => `${name} ಅವರ ಫೋನ್ ಸಂಖ್ಯೆ ಕಾಂಟ್ಯಾಕ್ಟ್‌ಗಳಲ್ಲಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ಫೋನ್ ಸಂಖ್ಯೆ ಹೇಳಿ.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) ಗೆ ₹${amount} ಕಳುಹಿಸಬೇಕೆ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.`,
    selectValidContactOrCancel: 'ದಯವಿಟ್ಟು ಸರಿಯಾದ ಹೆಸರನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ "ರದ್ದು" ಎಂದು ಹೇಳಿ.',
    phoneSavedNowPay: (label, phone, amount) => `${label} ಅವರ ಸಂಖ್ಯೆ ${phone} ಸೇವ್ ಆಗಿದೆ. ಈಗ ₹${amount} ಕಳುಹಿಸಬೇಕೆ? ಹೌದು ಅಥವಾ ಇಲ್ಲ?`,
    enterValidPhone: 'ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಗಳ ಫೋನ್ ಸಂಖ್ಯೆ ಹೇಳಿ ಅಥವಾ ಬರೆಯಿರಿ.',
    phoneSaved: (label, phone) => `ಸೇವ್ ಮಾಡಲಾಗಿದೆ: ${label} ಫೋನ್ ಸಂಖ್ಯೆ ${phone} ಮೆಮೊರಿಯಲ್ಲಿದೆ.`,
    notUnderstood: 'ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ, ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.',
    chooseContact: (n1, n2) => `${n1} ಅಥವಾ ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) ಗಾಗಿ ವಾಟ್ಸಾಪ್ ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ.`,
    youtubeReady: (dest) => `${dest} ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ.`,
    searchNoInfo: 'ಇದರ ಬಗ್ಗೆ ಸದ್ಯಕ್ಕೆ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ.',
    shoppingReady: 'ಉತ್ಪನ್ನ ಡೀಲ್‌ಗಳ ಹೋಲಿಕೆ ಸಿದ್ಧವಾಗಿದೆ.',
    grocerySearched: (provider, item) => `${provider} ನಲ್ಲಿ ${item} ಹುಡುಕಲಾಗಿದೆ.`,
    movieReady: 'ಚಲನಚಿತ್ರ ಪ್ರದರ್ಶನ ಸಮಯದ ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ.',
    medicineReminderSet: 'ಔಷಧಿ ಜ್ಞಾಪನೆ 10 ಸೆಕೆಂಡುಗಳಿಗೆ ಹೊಂದಿಸಲಾಗಿದೆ.',
    didYouTakeMedicine: 'ನೀವು ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿರಾ?',
    welcomeDashboard: (name) => `ಸ್ವಾಗತ ${name}! ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗಿದೆ.`,
  },

  kanglish: {
    cameraError: 'Camera permission denied athava camera sigthilla.',
    cameraCaptured: 'Photo capture aagide.',
    cameraClosed: 'Camera close aagide.',
    settingsClosed: 'Settings close aagide.',
    photoProcessError: 'Photo process maaduvaga samasye aagide.',
    photoReady: 'Photo ready aagide. Idhara bagge enadru kelbeku andre heli.',
    photoShareReady: (recipient) => `Photo ${recipient} ge kaluhisalu ready aagide.`,
    wakeGreeting: (name) => `Haudu, naanu ${name}. Heli, naanu nimage hege sahaya madali?`,
    repeatPrompt: 'Dayavittu nimma question keli, naanu help maadtini.',
    paymentCancelled: 'Payment cancel maadalaagide.',
    paymentReady: 'Sari, payment button ready aagide.',
    contactPhoneMissing: (name) => `${name} phone number contacts nalli illa. Dayavittu phone number heli.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) ge ₹${amount} kaluhisabeka? Haudu athava Illa heli.`,
    selectValidContactOrCancel: 'Dayavittu correct name select maadi athava Cancel heli.',
    phoneSavedNowPay: (label, phone, amount) => `${label} number ${phone} memory nalli save aagide. Eega ₹${amount} kaluhisabeka? Haudu athava Illa?`,
    enterValidPhone: 'Dayavittu correct 10-digit phone number heli athava type maadi.',
    phoneSaved: (label, phone) => `Save aagide: ${label} phone number ${phone} memory nalli ide.`,
    notUnderstood: 'Nanage artha aaglilla, dayavittu innomme heli.',
    chooseContact: (n1, n2) => `${n1} athava ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) ge WhatsApp link ready aagide.`,
    youtubeReady: (dest) => `${dest} link ready aagide.`,
    searchNoInfo: 'Idhara bagge eega mahithi sigalilla.',
    shoppingReady: 'Product deals compare maadalaagide.',
    grocerySearched: (provider, item) => `${provider} nalli ${item} search maadalaagide.`,
    movieReady: 'Movie showtimes search link ready aagide.',
    medicineReminderSet: 'Medicine reminder 10 seconds ge set maadide.',
    didYouTakeMedicine: 'Neevu medicine thagondra?',
    welcomeDashboard: (name) => `Swagatha ${name}! Dashboard open aagide.`,
  },

  mr: {
    cameraError: 'कॅमेरा परवानगी नाकारली किंवा कॅमेरा उपलब्ध नाही.',
    cameraCaptured: 'फोटो काढला आहे.',
    cameraClosed: 'कॅमेरा बंद केला.',
    settingsClosed: 'सेटिंग्ज बंद केल्या.',
    photoProcessError: 'फोटो प्रोसेस करताना त्रुटी आली.',
    photoReady: 'फोटो तयार आहे. याबद्दल काही विचारायचे असल्यास बोला.',
    photoShareReady: (recipient) => `फोटो ${recipient} ला पाठवण्यासाठी लिंक तयार आहे.`,
    wakeGreeting: (name) => `हो, मी ${name} आहे. सांगा, मी तुम्हाला काय मदत करू?`,
    repeatPrompt: 'कृपया तुमचा प्रश्न विचारा, मी मदत करेन.',
    paymentCancelled: 'पेमेंट रद्द केले आहे.',
    paymentReady: 'छान, पेमेंट बटण तयार आहे.',
    contactPhoneMissing: (name) => `${name} चा फोन नंबर सेव्ह नाही. कृपया फोन नंबर सांगा.`,
    confirmPayment: (name, phoneOrUpi, amount) => `${name} (${phoneOrUpi}) ला ₹${amount} पाठवायचे आहे का? हो किंवा नाही सांगा.`,
    selectValidContactOrCancel: 'कृपया योग्य नाव निवडा किंवा "रद्द करा" बोला.',
    phoneSavedNowPay: (label, phone, amount) => `${label} चा नंबर ${phone} सेव्ह झाला. आता ₹${amount} पाठवायचे आहे का? हो किंवा नाही?`,
    enterValidPhone: 'कृपया योग्य 10-अंकी फोन नंबर बोला किंवा लिहा.',
    phoneSaved: (label, phone) => `सेव्ह केले: ${label} चा फोन नंबर ${phone} मेमरीमध्ये आहे.`,
    notUnderstood: 'मला समजले नाही, कृपया पुन्हा बोला.',
    chooseContact: (n1, n2) => `${n1} की ${n2}?`,
    whatsappReady: (name, phone) => `${name} (${phone}) साठी व्हॉट्सअॅप लिंक तयार आहे.`,
    youtubeReady: (dest) => `${dest} लिंक तयार आहे.`,
    searchNoInfo: 'याबद्दल सध्या माहिती मिळू शकली नाही.',
    shoppingReady: 'प्रॉडक्ट डील्स कम्पेअर केल्या आहेत.',
    grocerySearched: (provider, item) => `${provider} वर ${item} शोधले आहे.`,
    movieReady: 'चित्रपट शोच्या वेळेची लिंक तयार आहे.',
    medicineReminderSet: 'औषधाचे रिमाइंडर 10 सेकंदांसाठी सेट केले आहे.',
    didYouTakeMedicine: 'तुम्ही औषध घेतले का?',
    welcomeDashboard: (name) => `स्वागत आहे ${name}! डॅशबोर्ड उघडला आहे.`,
  },
};

/**
 * Retrieve assistant reply in user's selected language
 * @param {string} key
 * @param {string} uiLang
 * @param {Object} [params]
 * @returns {string}
 */
export function getAssistantReply(key, uiLang = 'en', params = {}) {
  const lang = (uiLang || 'en').toLowerCase();
  const dict = ASSISTANT_REPLIES[lang] || ASSISTANT_REPLIES.en;
  const entry = dict[key] || ASSISTANT_REPLIES.en[key];

  if (typeof entry === 'function') {
    switch (key) {
      case 'photoShareReady':
        return entry(params.recipient || 'WhatsApp');
      case 'wakeGreeting':
        return entry(params.name || 'VoiceOK');
      case 'contactPhoneMissing':
        return entry(params.name || 'Contact');
      case 'confirmPayment':
        return entry(params.name || 'Payee', params.phoneOrUpi || '', params.amount || 0);
      case 'phoneSavedNowPay':
        return entry(params.label || 'Contact', params.phone || '', params.amount || 0);
      case 'phoneSaved':
        return entry(params.label || 'Contact', params.phone || '');
      case 'chooseContact':
        return entry(params.n1 || 'Option 1', params.n2 || 'Option 2');
      case 'whatsappReady':
        return entry(params.name || 'Contact', params.phone || '');
      case 'youtubeReady':
        return entry(params.dest || 'YouTube');
      case 'grocerySearched':
        return entry(params.provider || 'Swiggy', params.item || 'item');
      case 'welcomeDashboard':
        return entry(params.name || 'User');
      default:
        return entry(params);
    }
  }

  return entry || ASSISTANT_REPLIES.en[key] || '';
}
