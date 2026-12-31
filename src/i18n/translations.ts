import type { AppLanguage } from '../types/warehouse';

export interface Translations {
  appName: string;
  tagline: string;
  navDashboard: string;
  navItems: string;
  navMovements: string;
  navParties: string;
  navAnalytics: string;
  navCustomize: string;
  navSettings: string;
  stockIn: string;
  stockOut: string;
  adjustStock: string;
  reverse: string;
  reversed: string;
  searchPlaceholder: string;
  backupNow: string;
  backedUp: string;
  backupPending: string;
  offlineReady: string;
  totalItems: string;
  stockValue: string;
  lowStock: string;
  outOfStock: string;
  healthy: string;
  overstock: string;
  expiringSoon: string;
  loadDemoData: string;
  demoBannerTitle: string;
  demoBannerDesc: string;
  addItem: string;
  editItem: string;
  archive: string;
  save: string;
  cancel: string;
  exportCsv: string;
  printStockSheet: string;
  printChallan: string;
  scanBarcode: string;
  restock: string;
  topics: string;
  customFields: string;
  modules: string;
  unitsAndReasons: string;
  dashboardLayout: string;
  addTopic: string;
  addField: string;
  addUnit: string;
  addParty: string;
  addRack: string;
  suppliers: string;
  buyers: string;
  chartStockHealth: string;
  chartInOut: string;
  chartValuation: string;
  chartBreakdown: string;
  chartAbc: string;
  chartReorder: string;
  chartSupplyFlow: string;
  chartRackMap: string;
  groupBy: string;
  deadStock: string;
  fastMovers: string;
  cloudBackupTitle: string;
  offlineBackupTitle: string;
  restoreLatest: string;
  downloadBackup: string;
  restoreFile: string;
  signIn: string;
  signUp: string;
  signOut: string;
  settingsProfile: string;
  negativeStockToggle: string;
  language: string;
  confirmReverse: string;
  noDataYet: string;
  customizeHint: string;
  unitsLabel: string;
  valueLabel: string;
  all: string;
  notes: string;
  quantity: string;
  unitPrice: string;
  costPrice: string;
  reorderLevel: string;
  sku: string;
  barcode: string;
  rackLocation: string;
  batchNo: string;
  expiryDate: string;
  reasonTag: string;
  referenceNo: string;
  party: string;
  addLine: string;
  insufficientStock: string;
  movementSaved: string;
  resetDemo: string;
}

const en: Translations = {
  appName: 'Dokan-Save',
  tagline: 'Offline Shop & Warehouse Manager',
  navDashboard: 'Dashboard',
  navItems: 'Items',
  navMovements: 'Movements',
  navParties: 'Parties',
  navAnalytics: 'Charts',
  navCustomize: 'Customize',
  navSettings: 'Backup & Settings',
  stockIn: 'Stock In',
  stockOut: 'Stock Out',
  adjustStock: 'Adjust',
  reverse: 'Reverse',
  reversed: 'Reversed',
  searchPlaceholder: 'Search items, SKU, barcode, topic...',
  backupNow: 'Backup Now',
  backedUp: 'Backed up',
  backupPending: 'Backup pending',
  offlineReady: 'Offline Ready',
  totalItems: 'Active Items',
  stockValue: 'Stock Value',
  lowStock: 'Low Stock',
  outOfStock: 'Out of Stock',
  healthy: 'Healthy',
  overstock: 'Overstock',
  expiringSoon: 'Expiring Soon',
  loadDemoData: 'Load Demo Data',
  demoBannerTitle: 'Welcome to Dokan-Save! Ready offline.',
  demoBannerDesc: 'Add your first item manually, or load realistic Indian shop & warehouse sample data to explore all 8 live charts.',
  addItem: 'Add Item',
  editItem: 'Edit Item',
  archive: 'Archive',
  save: 'Save',
  cancel: 'Cancel',
  exportCsv: 'Export CSV',
  printStockSheet: 'Print / PDF',
  printChallan: 'Challan',
  scanBarcode: 'Scan Barcode',
  restock: 'Restock',
  topics: 'Topics / Categories',
  customFields: 'Custom Fields',
  modules: 'Optional Modules',
  unitsAndReasons: 'Units & Reasons',
  dashboardLayout: 'Dashboard Charts',
  addTopic: 'Add Topic',
  addField: 'Add Custom Field',
  addUnit: 'Add Unit',
  addParty: 'Add Party',
  addRack: 'Add Rack / Shelf',
  suppliers: 'Suppliers',
  buyers: 'Buyers / Shops',
  chartStockHealth: 'Stock Health Overview',
  chartInOut: 'Stock In vs Stock Out',
  chartValuation: 'Inventory Valuation Trend',
  chartBreakdown: 'Topic & Custom Field Breakdown',
  chartAbc: 'Fast Movers vs Dead Stock (ABC)',
  chartReorder: 'Low-Stock Reorder Alerts',
  chartSupplyFlow: 'Supply Flow Diagram',
  chartRackMap: 'Rack / Shelf Visual Map',
  groupBy: 'Group by',
  deadStock: 'Dead Stock (No Outgoing)',
  fastMovers: 'Fast Movers',
  cloudBackupTitle: 'Daily Cloud Backup & Account Recovery',
  offlineBackupTitle: 'Offline Encrypted Backup (.dsbak)',
  restoreLatest: 'Restore Latest',
  downloadBackup: 'Export Encrypted Backup',
  restoreFile: 'Restore from File',
  signIn: 'Sign In',
  signUp: 'Create Account',
  signOut: 'Sign Out',
  settingsProfile: 'Shop / Warehouse Profile',
  negativeStockToggle: 'Allow negative stock on Stock Out',
  language: 'Language',
  confirmReverse: 'Reverse this movement with an auditable reversal entry?',
  noDataYet: 'No records yet',
  customizeHint: 'Add unlimited topics, fields, units, and toggle optional modules for your own shop or warehouse.',
  unitsLabel: 'Units',
  valueLabel: 'Value (₹)',
  all: 'All',
  notes: 'Notes',
  quantity: 'Quantity',
  unitPrice: 'Supply / Sell Price',
  costPrice: 'Cost Price',
  reorderLevel: 'Reorder Level',
  sku: 'SKU / Code',
  barcode: 'Barcode',
  rackLocation: 'Rack / Shelf',
  batchNo: 'Batch No',
  expiryDate: 'Expiry Date',
  reasonTag: 'Reason',
  referenceNo: 'Reference / Bill No',
  party: 'Supplier / Buyer',
  addLine: 'Add Another Item',
  insufficientStock: 'Insufficient stock',
  movementSaved: 'Movement saved safely',
  resetDemo: 'Reset All Data',
};

const bn: Translations = {
  appName: 'Dokan-Save',
  tagline: 'অফলাইন দোকান ও গুদাম ম্যানেজার',
  navDashboard: 'ড্যাশবোর্ড',
  navItems: 'পণ্য তালিকা',
  navMovements: 'স্টক খাতা',
  navParties: 'সাপ্লায়ার/ক্রেতা',
  navAnalytics: 'চার্ট ও রিপোর্ট',
  navCustomize: 'কাস্টমাইজ',
  navSettings: 'ব্যাকআপ ও সেটিংস',
  stockIn: 'স্টক ইন',
  stockOut: 'স্টক আউট',
  adjustStock: 'স্টক সমন্বয়',
  reverse: 'বাতিল/রিভার্স',
  reversed: 'রিভার্সড',
  searchPlaceholder: 'পণ্য, কোড, বারকোড বা টপিক খুঁজুন...',
  backupNow: 'এখনই ব্যাকআপ',
  backedUp: 'ব্যাকআপ হয়েছে',
  backupPending: 'ব্যাকআপ বাকি',
  offlineReady: 'অফলাইনে প্রস্তুত',
  totalItems: 'মোট পণ্য',
  stockValue: 'মোট স্টক মূল্য',
  lowStock: 'কম স্টক',
  outOfStock: 'স্টক শেষ',
  healthy: 'ভালো অবস্থা',
  overstock: 'অতিরিক্ত স্টক',
  expiringSoon: 'মেয়াদ শেষ হচ্ছে',
  loadDemoData: 'ডেমো ডেটা লোড করুন',
  demoBannerTitle: 'Dokan-Save-এ স্বাগতম! অফলাইনে প্রস্তুত।',
  demoBannerDesc: 'নিজে পণ্য যোগ করুন অথবা ৮টি লাইভ চার্ট দেখতে নমুনা ডেটা লোড করুন।',
  addItem: 'পণ্য যোগ করুন',
  editItem: 'পণ্য সম্পাদনা',
  archive: 'আর্কাইভ',
  save: 'সংরক্ষণ',
  cancel: 'বাতিল',
  exportCsv: 'CSV এক্সপোর্ট',
  printStockSheet: 'প্রিন্ট / PDF',
  printChallan: 'চালান',
  scanBarcode: 'বারকোড স্ক্যান',
  restock: 'রিস্টক',
  topics: 'টপিক / বিভাগ',
  customFields: 'কাস্টম ফিল্ড',
  modules: 'ঐচ্ছিক মডিউল',
  unitsAndReasons: 'ইউনিট ও কারণ',
  dashboardLayout: 'ড্যাশবোর্ড চার্ট',
  addTopic: 'টপিক যোগ করুন',
  addField: 'কাস্টম ফিল্ড যোগ',
  addUnit: 'ইউনিট যোগ করুন',
  addParty: 'পার্টি যোগ করুন',
  addRack: 'র‍্যাক / তাক যোগ',
  suppliers: 'সাপ্লায়ার',
  buyers: 'ক্রেতা / দোকান',
  chartStockHealth: 'স্টক স্বাস্থ্য চিত্র',
  chartInOut: 'স্টক ইন বনাম স্টক আউট',
  chartValuation: 'মোট স্টক মূল্যের ট্রেন্ড',
  chartBreakdown: 'টপিক ও কাস্টম ফিল্ড বিভাজন',
  chartAbc: 'দ্রুত বিক্রি বনাম ধীর স্টক (ABC)',
  chartReorder: 'কম স্টক রিস্টক সতর্কতা',
  chartSupplyFlow: 'সাপ্লাই ফ্লো ডায়াগ্রাম',
  chartRackMap: 'র‍্যাক / তাক ভিজ্যুয়াল ম্যাপ',
  groupBy: 'গ্রুপ করুন',
  deadStock: 'ধীর / অবিক্রিত স্টক',
  fastMovers: 'দ্রুত চলমান পণ্য',
  cloudBackupTitle: 'দৈনিক ক্লাউড ব্যাকআপ ও রিকভারি',
  offlineBackupTitle: 'অফলাইন এনক্রিপ্টেড ব্যাকআপ (.dsbak)',
  restoreLatest: 'সর্বশেষ রিস্টোর',
  downloadBackup: 'এনক্রিপ্টেড ব্যাকআপ সেভ',
  restoreFile: 'ফাইল থেকে রিস্টোর',
  signIn: 'সাইন ইন',
  signUp: 'অ্যাকাউন্ট তৈরি',
  signOut: 'সাইন আউট',
  settingsProfile: 'দোকান / গুদাম প্রোফাইল',
  negativeStockToggle: 'স্টক আউটে নেগেটিভ স্টক অনুমোদন করুন',
  language: 'ভাষা',
  confirmReverse: 'অডিট রিভার্সাল এন্ট্রির মাধ্যমে এই মুভমেন্টটি রিভার্স করবেন?',
  noDataYet: 'এখনো কোনো তথ্য নেই',
  customizeHint: 'দোকান / গুদাম কাস্টমাইজ করুন — যত খুশি টপিক, ফিল্ড ও ইউনিট যোগ করুন।',
  unitsLabel: 'ইউনিট',
  valueLabel: 'মূল্য (₹)',
  all: 'সব',
  notes: 'নোট',
  quantity: 'পরিমাণ',
  unitPrice: 'বিক্রি / সাপ্লাই দাম',
  costPrice: 'কেনা দাম',
  reorderLevel: 'রিঅর্ডার সীমা',
  sku: 'কোড / SKU',
  barcode: 'বারকোড',
  rackLocation: 'র‍্যাক / তাক',
  batchNo: 'ব্যাচ নং',
  expiryDate: 'মেয়াদ উত্তীর্ণ',
  reasonTag: 'কারণ',
  referenceNo: 'বিল / রেফারেন্স নং',
  party: 'সাপ্লায়ার / ক্রেতা',
  addLine: 'আরো পণ্য যোগ করুন',
  insufficientStock: 'পর্যাপ্ত স্টক নেই',
  movementSaved: 'এন্ট্রি নিরাপদে সংরক্ষিত হয়েছে',
  resetDemo: 'সব ডেটা মুছে ফেলুন',
};

const hi: Translations = {
  appName: 'Dokan-Save',
  tagline: 'ऑफलाइन दुकान और गोदाम मैनेजर',
  navDashboard: 'डैशबोर्ड',
  navItems: 'सामान सूची',
  navMovements: 'स्टॉक खाता',
  navParties: 'सप्लायर/खरीदार',
  navAnalytics: 'चार्ट और रिपोर्ट',
  navCustomize: 'कस्टमाइज़',
  navSettings: 'बैकअप व सेटिंग्स',
  stockIn: 'स्टॉक इन',
  stockOut: 'स्टॉक आउट',
  adjustStock: 'स्टॉक समायोजन',
  reverse: 'रिवर्स',
  reversed: 'रिवर्स किया गया',
  searchPlaceholder: 'सामान, कोड, बारकोड या विषय खोजें...',
  backupNow: 'अभी बैकअप लें',
  backedUp: 'बैकअप पूर्ण',
  backupPending: 'बैकअप बाकी',
  offlineReady: 'ऑफलाइन तैयार',
  totalItems: 'कुल सामान',
  stockValue: 'कुल स्टॉक मूल्य',
  lowStock: 'कम स्टॉक',
  outOfStock: 'स्टॉक खत्म',
  healthy: 'स्वस्थ स्टॉक',
  overstock: 'अधिक स्टॉक',
  expiringSoon: 'जल्द समाप्त',
  loadDemoData: 'डेमो डेटा लोड करें',
  demoBannerTitle: 'Dokan-Save में आपका स्वागत है!',
  demoBannerDesc: 'अपना पहला सामान जोड़ें या सभी 8 लाइव चार्ट देखने के लिए डेमो डेटा लोड करें।',
  addItem: 'सामान जोड़ें',
  editItem: 'सामान संपादित करें',
  archive: 'आर्काइव',
  save: 'सेव करें',
  cancel: 'रद्द करें',
  exportCsv: 'CSV एक्सपोर्ट',
  printStockSheet: 'प्रिंट / PDF',
  printChallan: 'चालान',
  scanBarcode: 'बारकोड स्कैन',
  restock: 'रीस्टॉक',
  topics: 'विषय / श्रेणी',
  customFields: 'कस्टम फ़ील्ड',
  modules: 'वैकल्पिक मॉड्यूल',
  unitsAndReasons: 'यूनिट और कारण',
  dashboardLayout: 'डैशबोर्ड चार्ट',
  addTopic: 'विषय जोड़ें',
  addField: 'कस्टम फ़ील्ड जोड़ें',
  addUnit: 'यूनिट जोड़ें',
  addParty: 'पार्टी जोड़ें',
  addRack: 'रैक / शेल्फ जोड़ें',
  suppliers: 'सप्लायर',
  buyers: 'खरीदार / दुकान',
  chartStockHealth: 'स्टॉक स्वास्थ्य ओवरव्यू',
  chartInOut: 'स्टॉक इन बनाम स्टॉक आउट',
  chartValuation: 'इन्वेंटरी मूल्य ट्रेंड',
  chartBreakdown: 'विषय और कस्टम फ़ील्ड विभाजन',
  chartAbc: 'तेज़ बिकने वाला बनाम रुका स्टॉक (ABC)',
  chartReorder: 'कम स्टॉक रीऑर्डर अलर्ट',
  chartSupplyFlow: 'सप्लाई फ़्लो डायग्राम',
  chartRackMap: 'रैक / शेल्फ विज़ुअल मैप',
  groupBy: 'ग्रुप करें',
  deadStock: 'रुका हुआ स्टॉक',
  fastMovers: 'तेज़ मूविंग सामान',
  cloudBackupTitle: 'दैनिक क्लाउड बैकअप और रिकवरी',
  offlineBackupTitle: 'ऑफलाइन एन्क्रिप्टेड बैकअप (.dsbak)',
  restoreLatest: 'नवीनतम रीस्टोर',
  downloadBackup: 'एन्क्रिप्टेड बैकअप सेव',
  restoreFile: 'फ़ाइल से रीस्टोर',
  signIn: 'साइन इन',
  signUp: 'अकाउंट बनाएं',
  signOut: 'साइन आउट',
  settingsProfile: 'दुकान / गोदाम प्रोफ़ाइल',
  negativeStockToggle: 'स्टॉक आउट पर नेगेटिव स्टॉक की अनुमति दें',
  language: 'भाषा',
  confirmReverse: 'ऑडिट रिवर्सल एंट्री के साथ इस मूवमेंट को रिवर्स करें?',
  noDataYet: 'अभी कोई रिकॉर्ड नहीं',
  customizeHint: 'दुकान / गोदाम कस्टमाइज़ करें — असीमित विषय, फ़ील्ड और यूनिट जोड़ें।',
  unitsLabel: 'यूनिट',
  valueLabel: 'मूल्य (₹)',
  all: 'सभी',
  notes: 'नोट्स',
  quantity: 'मात्रा',
  unitPrice: 'सप्लाई / बिक्री मूल्य',
  costPrice: 'लागत मूल्य',
  reorderLevel: 'रीऑर्डर स्तर',
  sku: 'SKU / कोड',
  barcode: 'बारकोड',
  rackLocation: 'रैक / शेल्फ',
  batchNo: 'बैच नं',
  expiryDate: 'एक्सपायरी तिथि',
  reasonTag: 'कारण',
  referenceNo: 'बिल / संदर्भ नं',
  party: 'सप्लायर / खरीदार',
  addLine: 'एक और सामान जोड़ें',
  insufficientStock: 'पर्याप्त स्टॉक नहीं है',
  movementSaved: 'मूवमेंट सुरक्षित सेव हुआ',
  resetDemo: 'सारा डेटा रीसेट करें',
};

export const TRANSLATIONS: Record<AppLanguage, Translations> = { en, bn, hi };

export function getTranslations(lang: AppLanguage): Translations {
  return TRANSLATIONS[lang] ?? en;
}
