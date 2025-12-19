import { Language } from '../types';

export const translations: Record<Language, Record<string, string>> = {
  en: {
    // Welcome Screen
    welcome_title: 'Welcome to AgriSense',
    welcome_subtitle: 'Your AI-powered farming assistant',
    get_started: 'Get Started',
    
    // Language Screen
    select_language: 'Select Your Language',
    language_subtitle: 'Choose your preferred language',
    continue: 'Continue',
    
    // Location Screen
    location_title: 'Farm Location',
    detecting_location: 'Detecting your location...',
    location_detected: 'Location Detected',
    manual_selection: 'Or select manually',
    select_state: 'Select State',
    select_district: 'Select District',
    use_gps: 'Use GPS',
    
    // Dashboard
    dashboard: 'Dashboard',
    weather: 'Weather',
    soil_status: 'Soil Status',
    current_season: 'Current Season',
    risk_alerts: 'Risk Alerts',
    last_updated: 'Last updated',
    refresh: 'Pull to refresh',
    quick_actions: 'Quick Actions',
    crop_recommendations: 'Crop Recommendations',
    water_plan: 'Water & Fertilizer Plan',
    ai_chat: 'AI Chat Assistant',
    simulator: 'What-If Simulator',
    calendar: 'Farm Calendar',
    
    // Crop Recommendations
    risk_tolerance: 'Risk Tolerance',
    low_risk: 'Low Risk',
    high_risk: 'High Risk',
    safe_crops: 'Safe Crops',
    balanced_crops: 'Balanced Crops',
    high_profit_crops: 'High Profit Crops',
    expected_yield: 'Expected Yield',
    water_req: 'Water Requirement',
    confidence: 'Confidence',
    
    // Chat
    chat_title: 'AI Assistant',
    type_message: 'Type your message...',
    hold_to_record: 'Hold to record',
    suggestions: 'Quick Suggestions',
    
    // Simulator
    simulator_title: 'What-If Simulator',
    select_crop: 'Select Crop',
    sowing_month: 'Sowing Month',
    water_availability: 'Water Availability',
    run_simulation: 'Run Simulation',
    yield_estimate: 'Yield Estimate',
    risk_percentage: 'Risk',
    health_score: 'Health Score',
    
    // Plan
    plan_title: 'Water & Fertilizer Plan',
    water_schedule: 'Water Schedule',
    fertilizer_schedule: 'Fertilizer Schedule',
    stage: 'Stage',
    amount: 'Amount',
    frequency: 'Frequency',
    timing: 'Timing',
    
    // Calendar
    calendar_title: 'Farm Calendar',
    upcoming_activities: 'Upcoming Activities',
    mark_complete: 'Mark Complete',
    
    // Common
    loading: 'Loading...',
    error: 'Error',
    retry: 'Retry',
    save: 'Save',
    cancel: 'Cancel',
    ok: 'OK',
  },
  hi: {
    // Welcome Screen
    welcome_title: 'AgriSense में आपका स्वागत है',
    welcome_subtitle: 'आपका AI-संचालित खेती सहायक',
    get_started: 'शुरू करें',
    
    // Language Screen
    select_language: 'अपनी भाषा चुनें',
    language_subtitle: 'अपनी पसंदीदा भाषा चुनें',
    continue: 'जारी रखें',
    
    // Location Screen
    location_title: 'खेत का स्थान',
    detecting_location: 'आपका स्थान खोजा जा रहा है...',
    location_detected: 'स्थान मिल गया',
    manual_selection: 'या मैन्युअल रूप से चुनें',
    select_state: 'राज्य चुनें',
    select_district: 'जिला चुनें',
    use_gps: 'GPS उपयोग करें',
    
    // Dashboard
    dashboard: 'डैशबोर्ड',
    weather: 'मौसम',
    soil_status: 'मिट्टी की स्थिति',
    current_season: 'वर्तमान मौसम',
    risk_alerts: 'जोखिम चेतावनी',
    last_updated: 'अंतिम अपडेट',
    refresh: 'रीफ्रेश करने के लिए खींचें',
    quick_actions: 'त्वरित कार्य',
    crop_recommendations: 'फसल सिफारिशें',
    water_plan: 'पानी और उर्वरक योजना',
    ai_chat: 'AI चैट सहायक',
    simulator: 'क्या-अगर सिम्युलेटर',
    calendar: 'खेती कैलेंडर',
    
    // Crop Recommendations
    risk_tolerance: 'जोखिम सहनशीलता',
    low_risk: 'कम जोखिम',
    high_risk: 'उच्च जोखिम',
    safe_crops: 'सुरक्षित फसलें',
    balanced_crops: 'संतुलित फसलें',
    high_profit_crops: 'उच्च लाभ फसलें',
    expected_yield: 'अपेक्षित उपज',
    water_req: 'पानी की आवश्यकता',
    confidence: 'विश्वास',
    
    // Chat
    chat_title: 'AI सहायक',
    type_message: 'अपना संदेश टाइप करें...',
    hold_to_record: 'रिकॉर्ड करने के लिए दबाएं',
    suggestions: 'त्वरित सुझाव',
    
    // Simulator
    simulator_title: 'क्या-अगर सिम्युलेटर',
    select_crop: 'फसल चुनें',
    sowing_month: 'बुवाई का महीना',
    water_availability: 'पानी की उपलब्धता',
    run_simulation: 'सिम्युलेशन चलाएं',
    yield_estimate: 'उपज अनुमान',
    risk_percentage: 'जोखिम',
    health_score: 'स्वास्थ्य स्कोर',
    
    // Plan
    plan_title: 'पानी और उर्वरक योजना',
    water_schedule: 'पानी का कार्यक्रम',
    fertilizer_schedule: 'उर्वरक कार्यक्रम',
    stage: 'चरण',
    amount: 'मात्रा',
    frequency: 'आवृत्ति',
    timing: 'समय',
    
    // Calendar
    calendar_title: 'खेती कैलेंडर',
    upcoming_activities: 'आगामी गतिविधियां',
    mark_complete: 'पूर्ण चिह्नित करें',
    
    // Common
    loading: 'लोड हो रहा है...',
    error: 'त्रुटि',
    retry: 'पुनः प्रयास करें',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    ok: 'ठीक है',
  },
  te: {
    // Welcome Screen
    welcome_title: 'AgriSense కు స్వాగతం',
    welcome_subtitle: 'మీ AI-ఆధారిత వ్యవసాయ సహాయకుడు',
    get_started: 'ప్రారంభించండి',
    
    // Language Screen
    select_language: 'మీ భాషను ఎంచుకోండి',
    language_subtitle: 'మీకు ఇష్టమైన భాషను ఎంచుకోండి',
    continue: 'కొనసాగించు',
    
    // Location Screen
    location_title: 'పొలం స్థానం',
    detecting_location: 'మీ స్థానాన్ని గుర్తిస్తోంది...',
    location_detected: 'స్థానం కనుగొనబడింది',
    manual_selection: 'లేదా మాన్యువల్‌గా ఎంచుకోండి',
    select_state: 'రాష్ట్రం ఎంచుకోండి',
    select_district: 'జిల్లా ఎంచుకోండి',
    use_gps: 'GPS ఉపయోగించండి',
    
    // Dashboard
    dashboard: 'డాష్‌బోర్డ్',
    weather: 'వాతావరణం',
    soil_status: 'నేల స్థితి',
    current_season: 'ప్రస్తుత సీజన్',
    risk_alerts: 'ప్రమాద హెచ్చరికలు',
    last_updated: 'చివరిగా నవీకరించబడింది',
    refresh: 'రిఫ్రెష్ చేయడానికి లాగండి',
    quick_actions: 'త్వరిత చర్యలు',
    crop_recommendations: 'పంట సిఫార్సులు',
    water_plan: 'నీరు & ఎరువుల ప్రణాళిక',
    ai_chat: 'AI చాట్ సహాయకుడు',
    simulator: 'ఏమైతే-అయితే సిమ్యులేటర్',
    calendar: 'వ్యవసాయ క్యాలెండర్',
    
    // Crop Recommendations
    risk_tolerance: 'ప్రమాద సహనం',
    low_risk: 'తక్కువ ప్రమాదం',
    high_risk: 'అధిక ప్రమాదం',
    safe_crops: 'సురక్షిత పంటలు',
    balanced_crops: 'సమతుల్య పంటలు',
    high_profit_crops: 'అధిక లాభ పంటలు',
    expected_yield: 'అంచనా దిగుబడి',
    water_req: 'నీటి అవసరం',
    confidence: 'విశ్వాసం',
    
    // Chat
    chat_title: 'AI సహాయకుడు',
    type_message: 'మీ సందేశాన్ని టైప్ చేయండి...',
    hold_to_record: 'రికార్డ్ చేయడానికి పట్టుకోండి',
    suggestions: 'త్వరిత సూచనలు',
    
    // Simulator
    simulator_title: 'ఏమైతే-అయితే సిమ్యులేటర్',
    select_crop: 'పంట ఎంచుకోండి',
    sowing_month: 'విత్తన నెల',
    water_availability: 'నీటి లభ్యత',
    run_simulation: 'సిమ్యులేషన్ అమలు చేయండి',
    yield_estimate: 'దిగుబడి అంచనా',
    risk_percentage: 'ప్రమాదం',
    health_score: 'ఆరోగ్య స్కోర్',
    
    // Plan
    plan_title: 'నీరు & ఎరువుల ప్రణాళిక',
    water_schedule: 'నీటి షెడ్యూల్',
    fertilizer_schedule: 'ఎరువుల షెడ్యూల్',
    stage: 'దశ',
    amount: 'మొత్తం',
    frequency: 'ఫ్రీక్వెన్సీ',
    timing: 'సమయం',
    
    // Calendar
    calendar_title: 'వ్యవసాయ క్యాలెండర్',
    upcoming_activities: 'రాబోయే కార్యకలాపాలు',
    mark_complete: 'పూర్తయినట్లు గుర్తించండి',
    
    // Common
    loading: 'లోడ్ అవుతోంది...',
    error: 'లోపం',
    retry: 'మళ్లీ ప్రయత్నించండి',
    save: 'సేవ్ చేయండి',
    cancel: 'రద్దు చేయండి',
    ok: 'సరే',
  },
};

export const t = (key: string, language: Language): string => {
  return translations[language][key] || translations.en[key] || key;
};
