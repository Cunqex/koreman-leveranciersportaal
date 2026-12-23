/*
 * English / Hindi switch.
 *
 * The UI is written in English. When Hindi is selected, a MutationObserver
 * translates visible texts, placeholders and tooltips using the dictionary
 * below (exact matches + a few patterns for texts with numbers or dates).
 * User data (design names, notes, references) is never in the dictionary,
 * so it stays as typed. To improve a translation, edit HI below.
 */

export type Lang = 'en' | 'hi'
const KEY = 'koreman-lang'

export function getLang(): Lang {
  return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en'
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang)
  window.location.reload()
}

const HI: Record<string, string> = {
  // navigation & general
  'Dashboard': 'डैशबोर्ड',
  'My items': 'मेरे आइटम',
  'Rug tracker': 'कालीन ट्रैकर',
  'Orders': 'ऑर्डर',
  'Shipments': 'शिपमेंट',
  'Invoices & payments': 'इनवॉइस और भुगतान',
  'Suppliers & accounts': 'सप्लायर और अकाउंट',
  'Data & backup': 'डेटा और बैकअप',
  'My account': 'मेरा अकाउंट',
  'Log out': 'लॉग आउट',
  'Supplier Portal': 'सप्लायर पोर्टल',
  'Koreman admin': 'Koreman एडमिन',
  'Search rug, order no., design, customer reference…': 'कालीन, ऑर्डर नं., डिज़ाइन, ग्राहक संदर्भ खोजें…',
  'Search…': 'खोजें…',
  'Search': 'खोजें',
  'Back': 'वापस',
  '← Back': '← वापस',
  '← Orders': '← ऑर्डर',
  '← Shipments': '← शिपमेंट',
  '← Invoices': '← इनवॉइस',
  '← My items': '← मेरे आइटम',
  '← Rug tracker': '← कालीन ट्रैकर',
  'Menu': 'मेनू',
  'Cancel': 'रद्द करें',
  'Save': 'सेव करें',
  'Close': 'बंद करें',
  'Edit': 'बदलें',
  'Delete': 'हटाएँ',
  'Remove': 'हटाएँ',
  'Add': 'जोड़ें',
  'Update': 'अपडेट',
  'Confirm': 'पुष्टि करें',
  'Clear': 'साफ़ करें',
  'Done': 'हो गया',
  'Download': 'डाउनलोड',
  'Generate': 'बनाएँ',
  'Select': 'चुनें',
  'Select all': 'सभी चुनें',
  'Cards': 'कार्ड',
  'List': 'सूची',
  'Everything': 'सब कुछ',
  'Yes': 'हाँ',

  // login & account
  'Log in': 'लॉग इन',
  'Logging in…': 'लॉग इन हो रहा है…',
  'Username': 'यूज़रनेम',
  'Password': 'पासवर्ड',
  'Log in to update order status, shipments and invoices.': 'ऑर्डर स्टेटस, शिपमेंट और इनवॉइस अपडेट करने के लिए लॉग इन करें।',
  'Local test version: data is stored in this browser only.': 'टेस्ट वर्ज़न: डेटा सिर्फ़ इसी ब्राउज़र में सेव होता है।',
  'Username (Koreman: e-mail address)': 'यूज़रनेम (Koreman: ई-मेल पता)',
  'Your session has expired. Please log in again.': 'आपका सेशन खत्म हो गया है। कृपया फिर से लॉग इन करें।',
  'No connection to the server. Check your internet connection and try again.': 'सर्वर से कनेक्शन नहीं है। अपना इंटरनेट जाँचें और फिर कोशिश करें।',
  'Too many wrong passwords. Try again in 15 minutes.': 'बहुत बार गलत पासवर्ड। 15 मिनट बाद फिर कोशिश करें।',
  'Purchase order line:': 'परचेज़ ऑर्डर लाइन:',
  'Specification': 'विवरण',
  'Send': 'भेजें',
  'Messages': 'संदेश',
  'Message to Koreman…': 'Koreman को संदेश…',
  'No messages yet. Ask Koreman here if something about this item is not clear (colour, size, design).': 'अभी कोई संदेश नहीं। अगर इस आइटम के बारे में कुछ साफ़ नहीं है (रंग, साइज़, डिज़ाइन) तो यहाँ Koreman से पूछें।',
  '💬 New message': '💬 नया संदेश',
  'Read and reply': 'पढ़ें और जवाब दें',
  'Change expected date': 'तैयार होने की तारीख बदलें',
  'Set expected date': 'तैयार होने की तारीख डालें',
  'Reason for the new date *': 'नई तारीख का कारण *',
  'Reason for the new date': 'नई तारीख का कारण',
  'Koreman needs to know why the date changes, e.g. yarn delayed, dyeing redone.': 'Koreman को बताएँ कि तारीख क्यों बदल रही है, जैसे धागा देर से आया, रंगाई दोबारा हुई।',
  'Expected date saved': 'तारीख सेव हो गई',
  'Make': 'बनावट',
  'Ref.': 'रेफ़.',
  'No photo': 'फ़ोटो नहीं',
  'Hide list': 'सूची छिपाएँ',
  '+ Add': '+ जोड़ें',
  'Click the rugs and samples that go in this shipment. Check the colour and size: the photo can be the same for different colours.': 'इस शिपमेंट में जाने वाले कालीन और सैंपल पर क्लिक करें। रंग और साइज़ ज़रूर देखें: अलग रंगों की फ़ोटो एक जैसी हो सकती है।',
  'Composition': 'सामग्री (कंपोज़िशन)',
  'CAD / design drawing': 'CAD / डिज़ाइन ड्रॉइंग',
  '+ Upload CAD': '+ CAD अपलोड करें',
  'Upload CAD': 'CAD अपलोड करें',
  'CAD uploaded': 'CAD अपलोड हो गया',
  'CAD removed': 'CAD हटा दिया गया',
  'CAD requested': 'CAD चाहिए',
  'CAD awaiting approval': 'CAD मंज़ूरी बाकी',
  'CAD approved': 'CAD मंज़ूर',
  'New CAD needed': 'नया CAD चाहिए',
  'No CAD needed': 'CAD ज़रूरी नहीं',
  'No CAD needed for this item.': 'इस आइटम के लिए CAD ज़रूरी नहीं है।',
  'Koreman does not need a CAD for this item': 'Koreman को इस आइटम के लिए CAD नहीं चाहिए',
  'Koreman does not need a CAD for this item. Please wait for the official purchase order before you start production.': 'Koreman को इस आइटम के लिए CAD नहीं चाहिए। उत्पादन शुरू करने से पहले कृपया आधिकारिक परचेज़ ऑर्डर का इंतज़ार करें।',
  'This order is not placed yet. Koreman first needs the CAD of the items marked "CAD requested". Open an item to upload its CAD.': 'यह ऑर्डर अभी पक्का नहीं हुआ है। Koreman को पहले उन आइटम का CAD चाहिए जिन पर "CAD चाहिए" लिखा है। CAD अपलोड करने के लिए आइटम खोलें।',
  'This order is not placed yet. Please wait for the official purchase order before you start production.': 'यह ऑर्डर अभी पक्का नहीं हुआ है। उत्पादन शुरू करने से पहले कृपया आधिकारिक परचेज़ ऑर्डर का इंतज़ार करें।',
  'Not placed yet': 'अभी ऑर्डर पक्का नहीं',
  'Remove this CAD?': 'यह CAD हटाएँ?',
  'Open full size': 'पूरा आकार खोलें',
  'No CAD yet. Upload the CAD (as a picture: JPG or PNG) so Koreman can approve it.': 'अभी कोई CAD नहीं है। CAD (तस्वीर के रूप में: JPG या PNG) अपलोड करें ताकि Koreman उसे मंज़ूर कर सके।',
  'This order is not placed yet. Koreman first needs the CAD (design drawing). Please upload it below; Koreman will approve it or ask for changes.': 'यह ऑर्डर अभी पक्का नहीं हुआ है। Koreman को पहले CAD (डिज़ाइन ड्रॉइंग) चाहिए। कृपया नीचे अपलोड करें; Koreman उसे मंज़ूर करेगा या बदलाव बताएगा।',
  'Koreman approved the CAD. Please wait for the official purchase order before you start production.': 'Koreman ने CAD मंज़ूर कर दिया है। उत्पादन शुरू करने से पहले कृपया आधिकारिक परचेज़ ऑर्डर का इंतज़ार करें।',
  'This order is not placed yet. Koreman first needs the CAD of every item. Open an item to upload its CAD.': 'यह ऑर्डर अभी पक्का नहीं हुआ है। Koreman को पहले हर आइटम का CAD चाहिए। CAD अपलोड करने के लिए आइटम खोलें।',
  'Koreman asks for a CAD (design drawing) before the order is placed': 'ऑर्डर पक्का करने से पहले Koreman को CAD (डिज़ाइन ड्रॉइंग) चाहिए',
  'The CAD is uploaded, Koreman still has to approve it': 'CAD अपलोड हो गया है, Koreman की मंज़ूरी बाकी है',
  'Koreman approved the CAD': 'Koreman ने CAD मंज़ूर कर दिया',
  'Koreman rejected the CAD, please upload a new one': 'Koreman ने CAD नामंज़ूर किया, कृपया नया अपलोड करें',
  'Design (purchase order)': 'डिज़ाइन (परचेज़ ऑर्डर)',
  'Your reference': 'आपका संदर्भ',
  'Unknown username or password': 'यूज़रनेम या पासवर्ड गलत है',
  'Change password': 'पासवर्ड बदलें',
  'Current password': 'मौजूदा पासवर्ड',
  'New password': 'नया पासवर्ड',
  'Repeat new password': 'नया पासवर्ड दोबारा लिखें',
  'Password changed': 'पासवर्ड बदल गया',
  'Current password is wrong': 'मौजूदा पासवर्ड गलत है',
  'The new passwords do not match': 'नए पासवर्ड मेल नहीं खाते',
  'New password needs at least 8 characters': 'नए पासवर्ड में कम से कम 8 अक्षर होने चाहिए',

  // dashboard
  'Overview': 'सारांश',
  'Please keep the status of every Koreman order up to date here.': 'कृपया हर Koreman ऑर्डर का स्टेटस यहाँ अपडेट रखें।',
  'Status of all rugs and samples at our suppliers': 'सभी सप्लायरों के कालीन और सैंपल का स्टेटस',
  'Open items': 'खुले आइटम',
  'Need attention': 'ध्यान चाहिए',
  'Needs attention': 'ध्यान चाहिए',
  'On the way': 'रास्ते में',
  'Still to pay': 'बकाया भुगतान',
  'Koreman still has to pay': 'Koreman का बकाया भुगतान',
  'Confirm new orders and keep expected dates up to date': 'नए ऑर्डर कन्फ़र्म करें और तैयार होने की तारीख अपडेट रखें',
  'Awaiting confirmation or past the expected ready date': 'कन्फ़र्मेशन बाकी या तय तारीख निकल चुकी',
  'Everything is up to date.': 'सब कुछ अपडेट है।',
  'By status': 'स्टेटस के अनुसार',
  'Shipments on the way': 'रास्ते में शिपमेंट',
  'No shipments in transit.': 'कोई शिपमेंट रास्ते में नहीं है।',
  'Latest updates': 'ताज़ा अपडेट',
  'No activity yet.': 'अभी कोई गतिविधि नहीं।',
  'Per supplier': 'हर सप्लायर',
  'Last update': 'आख़िरी अपडेट',
  'Create shipment': 'शिपमेंट बनाएँ',
  'Approve': 'मंज़ूर करें',
  'Approve all': 'सभी मंज़ूर करें',
  'Reject': 'अस्वीकार करें',
  'Approved': 'मंज़ूर',
  'Rejected': 'अस्वीकृत',
  'All approved': 'सभी मंज़ूर',
  'Awaiting approval': 'मंज़ूरी बाकी',
  'Awaiting Koreman approval': 'Koreman की मंज़ूरी बाकी',
  'Created by the supplier, Koreman still has to approve it': 'सप्लायर ने बनाया, Koreman की मंज़ूरी बाकी है',
  'Reason for rejecting (visible to the supplier):': 'अस्वीकार करने का कारण (सप्लायर को दिखेगा):',

  // statuses
  'Awaiting confirmation': 'कन्फ़र्मेशन बाकी',
  'Confirmed': 'कन्फ़र्म',
  'In production': 'प्रोडक्शन में',
  'Ready': 'तैयार',
  'Shipped': 'भेज दिया',
  'Delivered': 'पहुँच गया',
  'On hold': 'रुका हुआ',
  'Cancelled': 'रद्द',
  'Order placed by Koreman, supplier still has to confirm': 'Koreman ने ऑर्डर दिया, सप्लायर को कन्फ़र्म करना है',
  'Supplier accepted the order': 'सप्लायर ने ऑर्डर स्वीकार किया',
  'Weaving / production has started': 'बुनाई / प्रोडक्शन शुरू',
  'Finished and waiting for shipment': 'तैयार, शिपमेंट का इंतज़ार',
  'On its way to the Netherlands': 'नीदरलैंड के रास्ते में',
  'Arrived at Koreman': 'Koreman पहुँच गया',
  'Paused, see note': 'रुका हुआ, नोट देखें',
  'Will not be produced': 'नहीं बनेगा',
  'Preparing': 'तैयारी में',
  'Arrived': 'पहुँच गया',
  'Completed': 'पूरा',
  'Late': 'देरी',
  'Open': 'खुला',
  'Paid': 'भुगतान हो गया',
  'Partly paid': 'आंशिक भुगतान',
  'Overdue': 'तारीख निकल गई',

  // items
  'Every rug and sample ordered by Koreman, with its current status': 'Koreman के ऑर्डर किए हर कालीन और सैंपल का मौजूदा स्टेटस',
  'All open (not shipped)': 'सभी खुले (भेजे नहीं गए)',
  'All suppliers': 'सभी सप्लायर',
  'Rugs & samples': 'कालीन और सैंपल',
  'Rug': 'कालीन',
  'Sample': 'सैंपल',
  'Other': 'अन्य',
  'Only late': 'सिर्फ़ देरी वाले',
  'Change status': 'स्टेटस बदलें',
  'No items match these filters.': 'इन फ़िल्टरों से कोई आइटम नहीं मिला।',
  'Search shipped and delivered items too': 'भेजे और पहुँचे आइटम में भी खोजें',
  'Order': 'ऑर्डर',
  'Item': 'आइटम',
  'Items': 'आइटम',
  'Size': 'साइज़',
  'Qty': 'मात्रा',
  'Supplier': 'सप्लायर',
  'Customer ref.': 'ग्राहक संदर्भ',
  'Status': 'स्टेटस',
  'Expected ready': 'तैयार होने की तारीख',
  'Shipment': 'शिपमेंट',
  'No photo yet': 'अभी कोई फ़ोटो नहीं',
  'No date yet': 'अभी कोई तारीख नहीं',
  'Unnamed item': 'बिना नाम का आइटम',
  'Update status': 'स्टेटस अपडेट करें',
  'Edit details': 'विवरण बदलें',
  'Progress': 'प्रगति',
  'Ordered': 'ऑर्डर हुआ',
  'Production started': 'प्रोडक्शन शुरू',
  'Expected ready:': 'तैयार होने की तारीख:',
  'Photos': 'फ़ोटो',
  '+ Add photos': '+ फ़ोटो जोड़ें',
  'Uploading…': 'अपलोड हो रहा है…',
  'No photos yet. Upload a photo of the rug in production or when it is finished.': 'अभी कोई फ़ोटो नहीं। प्रोडक्शन के दौरान या तैयार होने पर कालीन की फ़ोटो अपलोड करें।',
  'Details': 'विवरण',
  'Type': 'प्रकार',
  'Design': 'डिज़ाइन',
  'Quality': 'क्वालिटी',
  'Colour': 'रंग',
  'Quantity': 'मात्रा',
  'Price': 'कीमत',
  'Invoice': 'इनवॉइस',
  'Notes': 'नोट',
  'Koreman instructions:': 'Koreman के निर्देश:',
  'No note from the supplier.': 'सप्लायर का कोई नोट नहीं।',
  'Add / edit note': 'नोट जोड़ें / बदलें',
  'Edit supplier note': 'सप्लायर नोट बदलें',
  'Supplier note': 'सप्लायर नोट',
  'Save note': 'नोट सेव करें',
  'Note saved': 'नोट सेव हो गया',
  'History': 'इतिहास',
  'No changes recorded yet.': 'अभी कोई बदलाव दर्ज नहीं।',
  'Edit item': 'आइटम बदलें',
  'Delete item': 'आइटम हटाएँ',
  'Item saved': 'आइटम सेव हो गया',
  'Item added': 'आइटम जोड़ा गया',
  'Item deleted': 'आइटम हटाया गया',
  'Waiting for Koreman to approve this item. You can still change the details and add photos.': 'यह आइटम Koreman की मंज़ूरी का इंतज़ार कर रहा है। आप अभी भी विवरण बदल सकते हैं और फ़ोटो जोड़ सकते हैं।',
  'Koreman has to approve this item first': 'पहले Koreman को यह आइटम मंज़ूर करना होगा',
  'Previous': 'पिछला',
  '‹ Prev': '‹ पिछला',
  'Next ›': 'अगला ›',
  'Photo removed': 'फ़ोटो हटाई गई',

  // status dialog
  'Date': 'तारीख',
  'Confirmed on': 'कन्फ़र्म करने की तारीख',
  'Production started on': 'प्रोडक्शन शुरू होने की तारीख',
  'Ready on': 'तैयार होने की तारीख',
  'Delivered on': 'पहुँचने की तारीख',
  'Expected ready date': 'तैयार होने की अनुमानित तारीख',
  'When will it be finished?': 'यह कब तैयार होगा?',
  'Note (optional)': 'नोट (वैकल्पिक)',
  'Visible to Koreman, e.g. reason for delay': 'Koreman को दिखेगा, जैसे देरी का कारण',
  'Photos (optional)': 'फ़ोटो (वैकल्पिक)',
  'Choose photos': 'फ़ोटो चुनें',
  'No photo selected': 'कोई फ़ोटो नहीं चुनी',
  'E.g. the rug on the loom or finished': 'जैसे करघे पर या तैयार कालीन',
  'Added to every selected item': 'हर चुने गए आइटम में जुड़ेगी',
  'Update status ': 'स्टेटस अपडेट करें',

  // orders
  'Orders placed by Koreman': 'Koreman के दिए ऑर्डर',
  'Purchase orders placed with our suppliers': 'सप्लायरों को दिए गए ऑर्डर',
  'Search order, design, customer…': 'ऑर्डर, डिज़ाइन, ग्राहक खोजें…',
  'Show completed orders': 'पूरे हुए ऑर्डर दिखाएँ',
  '+ New order': '+ नया ऑर्डर',
  '+ New order / design proposal': '+ नया ऑर्डर / डिज़ाइन प्रस्ताव',
  '+ New shipment': '+ नया शिपमेंट',
  '+ New invoice': '+ नया इनवॉइस',
  'New order': 'नया ऑर्डर',
  'New design proposal': 'नया डिज़ाइन प्रस्ताव',
  'Design proposal': 'डिज़ाइन प्रस्ताव',
  'Proposal': 'प्रस्ताव',
  'What are you adding?': 'आप क्या जोड़ रहे हैं?',
  'Order from Koreman': 'Koreman से ऑर्डर',
  'Koreman ordered by email, phone or WhatsApp. Enter it here so the status can be tracked.': 'Koreman ने ईमेल, फ़ोन या WhatsApp से ऑर्डर दिया। स्टेटस ट्रैक करने के लिए इसे यहाँ दर्ज करें।',
  'A new design or sample you want to show Koreman. Add photos after saving; Koreman approves or rejects it.': 'नया डिज़ाइन या सैंपल जो आप Koreman को दिखाना चाहते हैं। सेव करने के बाद फ़ोटो जोड़ें; Koreman इसे मंज़ूर या अस्वीकार करेगा।',
  'Koreman gets a notification on their dashboard and approves the items before production.': 'Koreman को डैशबोर्ड पर सूचना मिलेगी और वे प्रोडक्शन से पहले आइटम मंज़ूर करेंगे।',
  'Reference': 'संदर्भ',
  'Koreman order / PO number': 'Koreman ऑर्डर / PO नंबर',
  'Leave empty to number it automatically': 'खाली छोड़ें, नंबर अपने आप बनेगा',
  'Order number': 'ऑर्डर नंबर',
  'Order number *': 'ऑर्डर नंबर *',
  'Order date': 'ऑर्डर की तारीख',
  'Required by': 'कब तक चाहिए',
  'Notes for Koreman': 'Koreman के लिए नोट',
  'Note for Koreman': 'Koreman के लिए नोट',
  'Notes for the supplier': 'सप्लायर के लिए नोट',
  '+ Add rug / sample': '+ कालीन / सैंपल जोड़ें',
  'Duplicate': 'कॉपी करें',
  'Send to Koreman for approval': 'मंज़ूरी के लिए Koreman को भेजें',
  'Sent to Koreman for approval': 'मंज़ूरी के लिए Koreman को भेजा गया',
  'Create order': 'ऑर्डर बनाएँ',
  'Order created': 'ऑर्डर बन गया',
  'Edit order': 'ऑर्डर बदलें',
  'Delete order': 'ऑर्डर हटाएँ',
  'Order saved': 'ऑर्डर सेव हो गया',
  'Add item': 'आइटम जोड़ें',
  'No items on this order.': 'इस ऑर्डर में कोई आइटम नहीं।',
  'Add at least one rug or sample': 'कम से कम एक कालीन या सैंपल जोड़ें',
  'Only Koreman can change this order': 'यह ऑर्डर सिर्फ़ Koreman बदल सकता है',
  'Only Koreman can delete this order': 'यह ऑर्डर सिर्फ़ Koreman हटा सकता है',
  'Only Koreman can delete this item': 'यह आइटम सिर्फ़ Koreman हटा सकता है',
  'No orders yet. Create the first one with “New order”.': 'अभी कोई ऑर्डर नहीं। “नया ऑर्डर” से पहला ऑर्डर बनाएँ।',

  // item editor
  'Design / name *': 'डिज़ाइन / नाम *',
  'Shape': 'आकार',
  'Rectangle': 'आयताकार',
  'Round': 'गोल',
  'Oval': 'अंडाकार',
  'Custom shape': 'अलग आकार',
  'Width (cm)': 'चौड़ाई (cm)',
  'Length (cm)': 'लंबाई (cm)',
  'Diameter (cm)': 'व्यास (cm)',
  'Price per': 'कीमत प्रति',
  'piece': 'पीस',
  'Customer reference': 'ग्राहक संदर्भ',
  'Instructions for supplier': 'सप्लायर के लिए निर्देश',
  'e.g. Sahara': 'जैसे Sahara',
  'e.g. Hand knotted wool/silk': 'जैसे हाथ से बुना ऊन/रेशम',
  'e.g. new design discussed on WhatsApp, colour from sample 3': 'जैसे WhatsApp पर बात हुआ नया डिज़ाइन, सैंपल 3 का रंग',

  // shipments
  'Which rugs and samples travel together to the Netherlands': 'कौन से कालीन और सैंपल एक साथ नीदरलैंड जा रहे हैं',
  'No shipments yet. When items are ready, create a shipment and add them to it.': 'अभी कोई शिपमेंट नहीं। आइटम तैयार होने पर शिपमेंट बनाएँ और उन्हें जोड़ें।',
  'Method': 'तरीका',
  'Departure': 'रवानगी',
  'ETA': 'पहुँचेगा',
  'item(s)': 'आइटम',
  'ready item(s) are not in a shipment yet.': 'तैयार आइटम अभी किसी शिपमेंट में नहीं हैं।',
  'Approved by Koreman': 'Koreman ने मंज़ूर किया',
  'Details updated': 'विवरण अपडेट हुआ',
  'Photo removed ': 'फ़ोटो हटाई गई',
  'Tracking': 'ट्रैकिंग',
  'Packing list': 'पैकिंग लिस्ट',
  'New shipment': 'नया शिपमेंट',
  'Group the rugs and samples that travel together.': 'साथ जाने वाले कालीन और सैंपल एक ग्रुप में रखें।',
  'What is in this shipment?': 'इस शिपमेंट में क्या है?',
  'No open items to ship. You can still create the shipment and add items later.': 'भेजने के लिए कोई खुला आइटम नहीं। आप शिपमेंट अभी बना सकते हैं और आइटम बाद में जोड़ सकते हैं।',
  'Shipment reference *': 'शिपमेंट संदर्भ *',
  'Carrier / forwarder': 'कैरियर / फ़ॉरवर्डर',
  'Tracking / AWB / B/L no.': 'ट्रैकिंग / AWB / B/L नं.',
  'Departure date': 'रवानगी की तारीख',
  'Arrival date': 'पहुँचने की तारीख',
  'Expected arrival (ETA)': 'पहुँचने की अनुमानित तारीख (ETA)',
  'ETA Netherlands': 'नीदरलैंड पहुँचने की तारीख',
  'Sea freight': 'समुद्री माल',
  'Air freight': 'हवाई माल',
  'Courier (DHL/FedEx/UPS)': 'कूरियर (DHL/FedEx/UPS)',
  'Road': 'सड़क',
  'Shipment created': 'शिपमेंट बन गया',
  'Shipment saved': 'शिपमेंट सेव हो गया',
  'Shipment deleted': 'शिपमेंट हटाया गया',
  'Mark as shipped': 'भेजा गया मार्क करें',
  'Mark as arrived': 'पहुँचा मार्क करें',
  'Shipment marked as shipped': 'शिपमेंट भेजा गया मार्क हुआ',
  'Shipment marked as arrived': 'शिपमेंट पहुँचा मार्क हुआ',
  'All items in this shipment will show as “Shipped” to Koreman.': 'इस शिपमेंट के सभी आइटम Koreman को “भेज दिया” दिखेंगे।',
  'All items in this shipment will show as “Delivered”.': 'इस शिपमेंट के सभी आइटम “पहुँच गया” दिखेंगे।',
  'Create invoice': 'इनवॉइस बनाएँ',
  'Edit shipment': 'शिपमेंट बदलें',
  'Delete shipment': 'शिपमेंट हटाएँ',
  'Packages': 'पैकेज',
  'Gross weight': 'कुल वज़न',
  'Invoices': 'इनवॉइस',
  'Contents & packing': 'सामान और पैकिंग',
  '+ Add items': '+ आइटम जोड़ें',
  'No items in this shipment yet.': 'इस शिपमेंट में अभी कोई आइटम नहीं।',
  'Package no.': 'पैकेज नं.',
  'Net kg': 'नेट kg',
  'Gross kg': 'ग्रॉस kg',
  'Totals': 'कुल',
  'Fill in package number and weights; they appear on the packing list. Changes save when you leave the field.': 'पैकेज नंबर और वज़न भरें; ये पैकिंग लिस्ट पर आएँगे। फ़ील्ड छोड़ते ही बदलाव सेव हो जाते हैं।',
  'No open items without a shipment.': 'बिना शिपमेंट के कोई खुला आइटम नहीं।',
  'Removed from shipment': 'शिपमेंट से हटाया गया',
  'Status reverted': 'स्टेटस वापस किया गया',
  'Print / save as PDF': 'प्रिंट / PDF सेव करें',
  'Print / PDF': 'प्रिंट / PDF',

  // invoices
  'Your invoices to Koreman and what is still open': 'Koreman को आपके इनवॉइस और बकाया राशि',
  'What we still have to pay our suppliers': 'सप्लायरों को अभी कितना देना है',
  'Outstanding': 'बकाया',
  'Paid so far': 'अब तक भुगतान',
  'Show paid invoices': 'भुगतान हुए इनवॉइस दिखाएँ',
  'All invoices are paid.': 'सभी इनवॉइस का भुगतान हो गया है।',
  'No invoices yet.': 'अभी कोई इनवॉइस नहीं।',
  'Due': 'देय तिथि',
  'Total': 'कुल',
  'Balance': 'बाकी',
  'New invoice': 'नया इनवॉइस',
  'Pick the rugs/samples you are invoicing; prices come from the order.': 'जिन कालीन/सैंपल का इनवॉइस बना रहे हैं उन्हें चुनें; कीमत ऑर्डर से आएगी।',
  'Invoice number *': 'इनवॉइस नंबर *',
  'Invoice date': 'इनवॉइस की तारीख',
  'Due date': 'भुगतान की तारीख',
  'Currency': 'मुद्रा',
  'Notes / bank details': 'नोट / बैंक विवरण',
  'Lines': 'लाइनें',
  '+ Free line (freight, etc.)': '+ अलग लाइन (भाड़ा आदि)',
  'Everything for this supplier is already invoiced.': 'इस सप्लायर का सब कुछ पहले से इनवॉइस हो चुका है।',
  'No lines yet.': 'अभी कोई लाइन नहीं।',
  'Description': 'विवरण',
  'Qty / m²': 'मात्रा / m²',
  'Unit price': 'यूनिट कीमत',
  'Amount': 'राशि',
  'Save invoice': 'इनवॉइस सेव करें',
  'Invoice created': 'इनवॉइस बन गया',
  'Invoice saved': 'इनवॉइस सेव हो गया',
  'Invoice deleted': 'इनवॉइस हटाया गया',
  'Payments': 'भुगतान',
  'No payments recorded yet.': 'अभी कोई भुगतान दर्ज नहीं।',
  'Payment date': 'भुगतान की तारीख',
  'Recorded by': 'दर्ज करने वाला',
  'Still to pay ': 'बकाया',
  'Invoice number is required': 'इनवॉइस नंबर ज़रूरी है',
  'This invoice already has payments and can only be changed by Koreman.': 'इस इनवॉइस पर भुगतान हो चुका है, इसे सिर्फ़ Koreman बदल सकता है।',

  // misc
  'Shipper': 'भेजने वाला',
  'Consignee': 'प्राप्तकर्ता',
  'Bill to': 'बिल प्राप्तकर्ता',
  'Account created': 'अकाउंट बन गया',
  'No access to this supplier': 'इस सप्लायर तक पहुँच नहीं',
  'This status follows from the shipment': 'यह स्टेटस शिपमेंट से अपने आप बदलता है',
}

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Welcome, (.+)$/, (m) => `स्वागत है, ${m[1]}`],
  [/^Item (\d+)$/, (m) => `आइटम ${m[1]}`],
  [/^(\d+) item\(s\)$/, (m) => `${m[1]} आइटम`],
  [/^(\d+) items?$/, (m) => `${m[1]} आइटम`],
  [/^(\d+) selected$/, (m) => `${m[1]} चुने गए`],
  [/^(\d+) photos$/, (m) => `${m[1]} फ़ोटो`],
  [/^Photos \((\d+)\)$/, (m) => `फ़ोटो (${m[1]})`],
  [/^Messages \((\d+)\)$/, (m) => `संदेश (${m[1]})`],
  [/^New messages \((\d+)\)$/, (m) => `नए संदेश (${m[1]})`],
  [/^CAD \/ design drawing \((\d+)\)$/, (m) => `CAD / डिज़ाइन ड्रॉइंग (${m[1]})`],
  [/^CADs Koreman is waiting for \((\d+)\)$/, (m) => `Koreman इन CAD का इंतज़ार कर रहा है (${m[1]})`],
  [/^Ready by (.+)$/, (m) => `तैयार: ${m[1]}`],
  [/^Was due (.+)$/, (m) => `तारीख निकल गई: ${m[1]}`],
  [/^Ready (\d.+)$/, (m) => `तैयार ${m[1]}`],
  [/^ready (\d.+)$/, (m) => `तैयार ${m[1]}`],
  [/^ETA (\d.+)$/, (m) => `पहुँचेगा ${m[1]}`],
  [/^Ordered (\d.+)$/, (m) => `ऑर्डर ${m[1]}`],
  [/^Required by (\d.+)$/, (m) => `कब तक चाहिए: ${m[1]}`],
  [/^Order ([A-Z]{2}-\d{4}-\d+)$/, (m) => `ऑर्डर ${m[1]}`],
  [/^Design proposal ([A-Z]{2}-\d{4}-\d+)$/, (m) => `डिज़ाइन प्रस्ताव ${m[1]}`],
  [/^Waiting for Koreman's approval \((\d+)\)$/, (m) => `Koreman की मंज़ूरी का इंतज़ार (${m[1]})`],
  [/^Waiting for your approval \((\d+)\)$/, (m) => `आपकी मंज़ूरी का इंतज़ार (${m[1]})`],
  [/^Approve (\d+) item\(s\)$/, (m) => `${m[1]} आइटम मंज़ूर करें`],
  [/^Add (\d+) item\(s\)$/, (m) => `${m[1]} आइटम जोड़ें`],
  [/^(\d+) items? updated$/, (m) => `${m[1]} आइटम अपडेट हुए`],
  [/^(\d+) photo\(s\) added$/, (m) => `${m[1]} फ़ोटो जोड़ी गईं`],
  [/^(\d+) item\(s\) are waiting for Koreman's approval\. You can still edit them until they are approved\.$/, (m) => `${m[1]} आइटम Koreman की मंज़ूरी का इंतज़ार कर रहे हैं। मंज़ूरी तक आप इन्हें बदल सकते हैं।`],
  [/^(\d+) ready item\(s\) are not in a shipment yet\.$/, (m) => `${m[1]} तैयार आइटम अभी किसी शिपमेंट में नहीं हैं।`],
  [/^Update (\d+) items$/, (m) => `${m[1]} आइटम अपडेट करें`],
  [/^Confirm whole order$/, () => 'पूरा ऑर्डर कन्फ़र्म करें'],
  [/^Confirm (\d+) new item\(s\)$/, (m) => `${m[1]} नए आइटम कन्फ़र्म करें`],
  [/^Status → ([^·]+?)( · .*)?$/, (m) => `स्टेटस → ${HI[m[1].trim()] ?? m[1]}${m[2] ?? ''}`],
  [/^Shipment (\S+) marked as (shipped|arrived|preparing)$/, (m) => `शिपमेंट ${m[1]}: ${{ shipped: 'भेज दिया', arrived: 'पहुँच गया', preparing: 'तैयारी में' }[m[2]]}`],
  [/^Note: (.+)$/, (m) => `नोट: ${m[1]}`],
  [/^Rejected by Koreman(.*)$/, (m) => `Koreman ने अस्वीकार किया${m[1]}`],
  [/^Expected ready date → (.+)$/, (m) => `तैयार होने की तारीख → ${m[1]}`],
  [/^(Order|Design proposal) (\S+) created with (\d+) item\(s\)(.*)$/, (m) => `${m[1] === 'Order' ? 'ऑर्डर' : 'डिज़ाइन प्रस्ताव'} ${m[2]} बनाया गया, ${m[3]} आइटम${m[4] ? ' (Koreman की मंज़ूरी बाकी)' : ''}`],
  [/^Shipment (\S+) created with (\d+) item\(s\)$/, (m) => `शिपमेंट ${m[1]} बनाया गया, ${m[2]} आइटम`],
  [/^Invoice (\S+) created$/, (m) => `इनवॉइस ${m[1]} बनाया गया`],
  [/^Undo “(.+)”$/, (m) => `“${m[1]}” वापस लें`],
  [/^Shipment (.+)$/, (m) => `शिपमेंट ${m[1]}`],
  [/^Invoice (.+)$/, (m) => `इनवॉइस ${m[1]}`],
]

/** Translate one string (used for confirm/prompt texts). */
export function t(text: string): string {
  if (getLang() !== 'hi') return text
  const trimmed = text.trim()
  if (!trimmed) return text
  const hit = HI[trimmed]
  if (hit) return text.replace(trimmed, hit)
  for (const [re, fn] of PATTERNS) {
    const m = trimmed.match(re)
    if (m) return text.replace(trimmed, fn(m))
  }
  return text
}

const ATTRS = ['placeholder', 'title', 'aria-label']
const done = new WeakMap<Node, string>() // node -> text we wrote

function translateText(node: Text) {
  const v = node.nodeValue
  if (!v || done.get(node) === v) return
  const parent = node.parentElement
  if (parent && (parent.closest('[data-notranslate]') || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) return
  const out = t(v)
  if (out !== v) {
    done.set(node, out)
    node.nodeValue = out
  }
}

function translateEl(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a)
    if (v) {
      const out = t(v)
      if (out !== v) el.setAttribute(a, out)
    }
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return translateText(root as Text)
  if (root.nodeType !== Node.ELEMENT_NODE) return
  translateEl(root as Element)
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n: Node | null = tw.nextNode()
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n as Text)
    else translateEl(n as Element)
    n = tw.nextNode()
  }
}

export function startTranslation() {
  const lang = getLang()
  document.documentElement.lang = lang
  if (lang !== 'hi') return
  document.documentElement.classList.add('lang-hi')
  const origConfirm = window.confirm.bind(window)
  const origPrompt = window.prompt.bind(window)
  window.confirm = (msg?: string) => origConfirm(msg ? t(msg) : msg)
  window.prompt = (msg?: string, def?: string) => origPrompt(msg ? t(msg) : msg, def)
  walk(document.body)
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') translateText(m.target as Text)
      else if (m.type === 'attributes') translateEl(m.target as Element)
      else m.addedNodes.forEach(walk)
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
}
