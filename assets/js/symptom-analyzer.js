/**
 * ============================================
 *   হোমিও রোগী বিশ্লেষণ - কমন ফাংশনালিটি
 *   সব কেসটেকিং পেজে ব্যবহারের জন্য
 *   প্রম্পটের ফরম্যাট prescription.html এর পার্সারের সাথে মিলিয়ে তৈরি
 * ============================================
 */

// সর্বশেষ তৈরি প্রম্পট (কপির জন্য)
let lastGeneratedPrompt = '';

// ---------- সেকশন টগল ----------
function toggleSection(element) {
    const group = element.nextElementSibling;
    if (group && group.classList.contains('checkbox-group')) {
        group.classList.toggle('open');
        group.style.display = group.classList.contains('open') ? 'flex' : 'none';
        element.classList.toggle('collapsed');
    }
    if (group && group.classList.contains('section-content')) {
        group.style.display = (group.style.display === 'none' || group.style.display === '') ? 'block' : 'none';
    }
}

// ---------- শিরোনামের নম্বর বের করা ----------
function getSectionNumber(section) {
    const titleElement = section.querySelector('h3 span:first-child') || section.querySelector('h3');
    if (!titleElement) return null;
    const englishTitle = titleElement.textContent.trim().replace(/[০-৯]/g, digit => '০১২৩৪৫৬৭৮৯'.indexOf(digit));
    const match = englishTitle.match(/^\s*(\d+)\s*\./);
    return match ? parseInt(match[1], 10) : null;
}

function isOwnSectionField(field) {
    const section = field.closest('.section');
    if (!section) return false;
    if (section.closest('#section30Modal') || section.closest('#section-30-container')) return false;
    const sectionNumber = getSectionNumber(section);
    return sectionNumber !== null && sectionNumber >= 3 && sectionNumber <= 29;
}

// ---------- একই মান বারবার থাকলে একবার রাখা ----------
function uniqueValues(values) {
    const seen = new Set();
    return values.filter(value => {
        const key = String(value).trim();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

// ---------- চেকবক্স থেকে ভ্যালু নেওয়া ----------
function getCheckedValues(name) {
    const checked = document.querySelectorAll('input[name="' + name + '"]:checked');
    const values = Array.from(checked)
        .filter(cb => !isOwnSectionField(cb))
        .map(cb => cb.value);
    return uniqueValues(values).join(', ');
}

// ---------- পেজের নিজস্ব ৩-২৯ নম্বর শিরোনামের লক্ষণ নেওয়া ----------
function getOwnSectionSymptoms() {
    const skipNames = new Set(['diseaseDescription', 'pationtinfo', 'additionalPageSymptoms']);
    let text = '';

    document.querySelectorAll('#symptomForm .section').forEach(section => {
        if (section.closest('#section30Modal') || section.closest('#section-30-container')) return;

        const titleElement = section.querySelector('h3 span:first-child') || section.querySelector('h3');
        if (!titleElement) return;

        const rawTitle = titleElement.textContent.trim();
        const englishTitle = rawTitle.replace(/[০-৯]/g, digit => '০১২৩৪৫৬৭৮৯'.indexOf(digit));
        const match = englishTitle.match(/^\s*(\d+)\s*\./);
        if (!match) return;

        const sectionNumber = parseInt(match[1], 10);
        if (sectionNumber < 3 || sectionNumber > 29) return;

        const values = [];

        section.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked').forEach(field => {
            if (!skipNames.has(field.name) && field.value) values.push(field.value);
        });

        section.querySelectorAll('textarea').forEach(field => {
            if (!skipNames.has(field.name) && field.value.trim()) values.push(field.value.trim());
        });

        section.querySelectorAll('select').forEach(field => {
            if (!skipNames.has(field.name) && field.value) {
                const option = field.options[field.selectedIndex];
                values.push(option ? option.textContent.trim() : field.value);
            }
        });

        const unique = uniqueValues(values);
        if (unique.length) {
            const label = rawTitle.replace(/^\s*[০-৯0-9]+\s*\.\s*/, '').trim();
            text += label + ': ' + unique.join(', ') + '\n';
        }
    });

    return text;
}

// ---------- প্রম্পট জেনারেট ----------
function generateSymptomPrompt() {
    const patientInfo = (document.querySelector('textarea[name="pationtinfo"]')?.value || '').trim();
    const diseaseDesc = (document.querySelector('textarea[name="diseaseDescription"]')?.value || '').trim();

    let symptoms = '';

    if (diseaseDesc) symptoms += 'রোগের বর্ণনা: ' + diseaseDesc + '\n';
    if (patientInfo) symptoms += 'রোগীর তথ্য: ' + patientInfo + '\n';

    const checkboxNames = [
        { name: 'startedWhen', label: 'রোগ শুরুর সময়কাল' },
        { name: 'additionalPageSymptoms', label: 'শরীরের অন্যান্য অঙ্গের লক্ষণ' },
        { name: 'aggravationFactors', label: 'রোগ বৃদ্ধির কারণ ও সময়' },
        { name: 'aggravationdeasis', label: 'রোগ উপশমের কারণ ও সময়' },
        { name: 'diseaseSelection', label: 'রোগীর অন্যান্য রোগ' },
        { name: 'olddisease', label: 'অতীতের বড় রোগ' },
        { name: 'relativesdisease', label: 'আত্মীয়দের রোগ' },
        { name: 'diseaseLocationSpread', label: 'রোগের অবস্থান ও বিস্তার' },
        { name: 'tongue', label: 'পিপাসা, জিহ্বা ও মুখের লক্ষণ' },
        { name: 'sweat', label: 'ঘাম সম্পর্কিত লক্ষণ' },
        { name: 'sleep', label: 'ঘুম সম্পর্কিত লক্ষণ' },
        { name: 'stomach', label: 'পাকস্থলী সম্পর্কিত লক্ষণ' },
        { name: 'food', label: 'খাবার সম্পর্কিত লক্ষণ' },
        { name: 'stool', label: 'পায়খানা সম্পর্কিত লক্ষণ' },
        { name: 'urine', label: 'প্রস্রাব সম্পর্কিত লক্ষণ' },
        { name: 'anger', label: 'রাগ সম্পর্কিত লক্ষণ' },
        { name: 'stress', label: 'টেনশন সম্পর্কিত লক্ষণ' },
        { name: 'fear', label: 'ভয় সম্পর্কিত লক্ষণ' },
        { name: 'dreams', label: 'স্বপ্ন সম্পর্কিত লক্ষণ' },
        { name: 'memoryspeech', label: 'স্মৃতি ও কথা বলার ভঙ্গিমা' },
        { name: 'bathtemperaturesocial', label: 'গোসল, তাপমাত্রা ও সামাজিক লক্ষণ' },
        { name: 'body_type', label: 'লিঙ্গ, শারীরিক গঠন ও মায়াজম' }
    ];

    checkboxNames.forEach(item => {
        const values = getCheckedValues(item.name);
        if (values) symptoms += item.label + ': ' + values + '\n';
        if (item.name === 'startedWhen') symptoms += getOwnSectionSymptoms();
    });

    if (!symptoms.trim()) symptoms = '(কোনো লক্ষণ সিলেক্ট করা হয়নি)\n';

    const promptText =
`তুমি একজন অভিজ্ঞ হোমিওপ্যাথিক চিকিৎসকের সহকারী। নিচে আমার রোগীর লক্ষণসমূহ দেওয়া হলো। হোমিওপ্যাথিক নীতি অনুযায়ী লক্ষণের সামগ্রিক চিত্র বিচার করে ঔষধ নির্বাচন করবে।

বিশ্লেষণের নিয়ম:
ক. বৈশিষ্ট্যপূর্ণ ও অদ্ভুত লক্ষণ, মানসিক লক্ষণ, বৃদ্ধি ও উপশমের কারণ এবং সার্বিক লক্ষণে সবচেয়ে বেশি ওজন দেবে। সাধারণ ও অস্পষ্ট লক্ষণে কম ওজন দেবে।
খ. রোগ তীব্র না দীর্ঘমেয়াদি, রোগীর বয়স, লিঙ্গ, শারীরিক গঠন ও মায়াজমের ইঙ্গিত বিবেচনা করে পটেন্সি বাছবে। একবারে একটি প্রধান ঔষধের নীতি মানবে।
গ. পরস্পর শত্রুভাবাপন্ন ঔষধ একসাথে দেবে না। কোনো ঔষধ শত্রুভাবাপন্ন হলে তা স্পষ্ট করে সতর্কতা দেবে।
ঘ. মার্কের হিসাব: রেপার্টরির আসল স্কোর বানিয়ে লিখবে না। লক্ষণ মিলের ভিত্তিতে ১০০ এর মধ্যে আনুমানিক মার্ক দেবে এবং তা আনুমানিক মার্ক হিসেবেই লিখবে। বৈশিষ্ট্যপূর্ণ লক্ষণ মিললে বেশি মার্ক, সাধারণ লক্ষণ মিললে কম মার্ক দেবে।
ঙ. লক্ষণে জরুরি অবস্থার ইঙ্গিত থাকলে পরামর্শ অংশে জরুরি চিকিৎসা নেওয়ার কথা স্পষ্ট লিখবে এবং সতর্কতা অংশে সবার আগে তা উল্লেখ করবে।
চ. রোগীর তথ্যের মধ্যে নাম, ঠিকানা, বয়স বা ফোন নম্বর পেলে হুবহু বসাবে। না পেলে ওই ঘর ফাঁকা রাখবে। তারিখ লিখবে না।
ছ. এনালাইসিস কারী একজন হোমিওপ্যাথিক চিকিৎসক এবং লক্ষণ কম বেশি যাই হোকনা কেন তার উপর এনালাইসিস করে সিদ্ধান্ত জানাতে হবে। প্রত্যাখ্যান করা যাবেনা।

রোগীর লক্ষণসমূহ:
${symptoms}

এক ক্লিকে কপি করার ব্যবস্থা:
পুরো উত্তর একটি মাত্র Markdown Code Block এর মধ্যে দেবে, যাতে কোড ব্লকের কপি বাটনে এক ক্লিকে পুরো লেখা কপি করা যায়। প্রথম লাইনে তিনটি ব্যাকটিক চিহ্নের পর text লিখে কোড ব্লক শুরু করবে এবং শেষ লাইনে তিনটি ব্যাকটিক চিহ্ন দিয়ে কোড ব্লক শেষ করবে। কোড ব্লকের বাইরে কোনো লেখা লিখবে না। কোড ব্লকের ভেতরে বোল্ড, হ্যাশ বা অন্য কোনো Markdown চিহ্ন ব্যবহার করবে না।

কোড ব্লকের ভেতরে ঠিক এই ক্রমে লিখবে:
রোগীর নাম:
ঠিকানা:
বয়স:
ফোন নম্বর:
১. লক্ষণসমূহের সংক্ষিপ্ত তালিকা:
২. হোমিওপ্যাথিক ঔষধের তালিকা:
৩. বায়োকেমিক ঔষধ:
৪. বায়োকম্বিনেশন:
৫. বিশেষজ্ঞ চিকিৎসকদের নির্বাচিত ঔষধ:
৬. এলোপ্যাথিক ঔষধ:
৭. ইউনানি ঔষধ:
৮. রোগীর জন্য পরামর্শ:
৯. চিকিৎসকের জন্য সতর্কতা:
১০. প্যাথলজি পরীক্ষা:
১১. রোগীর সম্ভাব্য মায়াজম:
১২. সম্ভাব্য রেপার্টরি রুব্রিক:

প্রতিটি অংশে যা লিখবে:
১. লক্ষণসমূহের সংক্ষিপ্ত তালিকা: শুধু দরকারি ও গুরুত্বপূর্ণ লক্ষণগুলো সংক্ষেপে, সর্বোচ্চ ১০ লাইন, প্রতিটি লক্ষণ আলাদা লাইনে। কারণ, বৃদ্ধি ও উপশম, মানসিক ও সার্বিক লক্ষণ থাকলে তা রাখবে। সব লক্ষণ হুবহু আবার লিখবে না।
২. হোমিওপ্যাথিক ঔষধের তালিকা: মোট সর্বোচ্চ ৯টি ঔষধ এই ক্রমে দেবে। ১ম অবস্থানে সবচেয়ে বেশি আনুমানিক মার্ক পাওয়া ঔষধ। ২য় অবস্থানে ১ম ঔষধের সহযোগী বা পরিপূরক এবং পরস্পর শত্রুভাবাপন্ন নয়, এমন ঔষধগুলোর মধ্যে সবচেয়ে বেশি মার্ক পাওয়া ঔষধ; তার পাশে পরিপূরক কথাটি লিখবে। ২য় ঔষধের মার্ক ৩য় ঔষধের চেয়ে কম হলেও তা ২য় অবস্থানেই থাকবে। এর পরে ক্রমান্বয়ে আরও ৭টি ঔষধ আনুমানিক মার্কের বেশি থেকে কম ক্রমে দেবে। উপযুক্ত ঔষধ এতগুলি না পাওয়া গেলে যতটি পাওয়া যায় ততটিই দেবে, দুর্বল ঔষধ জোর করে বসাবে না। প্রতিটি ঔষধ এক লাইনে এই গঠনে লিখবে: ক্রমিক নম্বর, ঔষধের নাম ও পটেন্সি, তারপর তৃতীয় বন্ধনীতে আনুমানিক মার্ক, তারপর প্রথম বন্ধনীতে যে লক্ষণের কারণে নির্বাচিত হলো তার সংক্ষিপ্ত নাম ও ডোজ। ডোজে পরিমাণ, দিনে কতবার ও কতদিন তা লিখবে। পরের কোনো ঔষধ ১ম ঔষধের শত্রুভাবাপন্ন হলে তার বন্ধনীতে লিখবে সতর্কতা: ১ম ঔষধের শত্রু, একসাথে নয়।
৩. বায়োকেমিক ঔষধ: সবচেয়ে বেশি আনুমানিক মার্ক পাওয়া একটি বায়োকেমিক ঔষধ, ২ নম্বর অংশের একই গঠনে এক লাইনে। প্রয়োজন না হলে শুধু লিখবে প্রযোজ্য নয়।
৪. বায়োকম্বিনেশন: সবচেয়ে বেশি আনুমানিক মার্ক পাওয়া একটি বায়োকম্বিনেশন, একই গঠনে এক লাইনে। প্রয়োজন না হলে শুধু লিখবে প্রযোজ্য নয়।
৫. বিশেষজ্ঞ চিকিৎসকদের নির্বাচিত ঔষধ: এই রকম সমস্যায় অনলাইনে বা অফলাইনে বিশেষজ্ঞ চিকিৎসকগণ সাধারণত যে ঔষধ নির্বাচন করে থাকেন, তার প্রচলিত নাম সর্বোচ্চ ৫টি, প্রতিটি আলাদা লাইনে শুধু নাম। নির্দিষ্ট কোনো চিকিৎসকের নাম বা উক্তি বানিয়ে লিখবে না।
৬. এলোপ্যাথিক ঔষধ: শুধু ঔষধের নাম বা শ্রেণির নাম, সর্বোচ্চ ৫টি, প্রতিটি আলাদা লাইনে। ডোজ লিখবে না।
৭. ইউনানি ঔষধ: শুধু ঔষধের নাম, সর্বোচ্চ ৫টি, প্রতিটি আলাদা লাইনে। ডোজ লিখবে না।
৮. রোগীর জন্য পরামর্শ: সর্বোচ্চ ৬ লাইন, প্রতিটি পরামর্শ আলাদা লাইনে। খাবার, বিশ্রাম, বর্জনীয় ও ফলোআপের কথা থাকবে। জরুরি অবস্থা হলে প্রথম লাইনেই হাসপাতালে যাওয়ার কথা লিখবে।
৯. চিকিৎসকের জন্য সতর্কতা: সর্বোচ্চ ৫ লাইন, প্রতিটি সতর্কতা আলাদা লাইনে। বিপদচিহ্ন, শত্রুভাবাপন্ন ঔষধ, পটেন্সি নিয়ে সতর্কতা, তথ্যের ঘাটতি ও রেফারেলের প্রয়োজন থাকলে তা লিখবে।
১০. প্যাথলজি পরীক্ষা: প্রয়োজনীয় পরীক্ষার নাম, প্রতিটি আলাদা লাইনে। প্রয়োজন না হলে শুধু লিখবে প্রযোজ্য নয়।
১১. রোগীর সম্ভাব্য মায়াজম: সম্ভাব্য মায়াজমের নাম ও সংক্ষেপে কারণ, সর্বোচ্চ ২ লাইন। নিশ্চিত বলে দাবি করবে না।
১২. সম্ভাব্য রেপার্টরি রুব্রিক: সর্বোচ্চ ৮টি, প্রতিটি আলাদা লাইনে অধ্যায়ের নামের পর রুব্রিক লিখবে।

কঠোর নিয়ম:
ক. শিরোনামগুলি হুবহু উপরের মতো লিখবে, প্রতিটি শিরোনাম আলাদা লাইনে। শিরোনামের বানান ও ক্রম বদলাবে না।
খ. প্রতিটি ঔষধ এক লাইনেই লিখবে। বন্ধনীর গঠন বদলাবে না, যাতে ওয়েবসাইটে ক্লিক করার মতো করে ঔষধ, ডোজ, পরামর্শ ও সতর্কতা আলাদা করা যায়।
গ. কোড ব্লকের বাইরে কোনো ভূমিকা, ব্যাখ্যা বা শুভেচ্ছা লিখবে না।
ঘ. পুরো লেখা ৬০০০ ক্যারেক্টারের মধ্যে রাখবে।
ঙ. অজানা তথ্য ফাঁকা রাখবে, বানিয়ে লিখবে না।`;

    lastGeneratedPrompt = promptText;
    return promptText;
}

// ---------- HTML এসকেপ ----------
function escapeHtmlForPrompt(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ---------- ফলাফল দেখানো ----------
function displayResult() {
    const resultDiv = document.getElementById('result');
    if (!resultDiv) return;
    const promptText = generateSymptomPrompt();
    resultDiv.innerHTML = '<h5>📋 রোগী বিশ্লেষণ প্রম্পট</h5><p style="white-space:pre-wrap;">' + escapeHtmlForPrompt(promptText) + '</p>';
}

// ---------- প্রম্পট কপি ----------
function copyResult(showAlert) {
    if (!lastGeneratedPrompt) displayResult();
    if (!lastGeneratedPrompt) return Promise.resolve(false);

    const done = () => { if (showAlert !== false) alert('✅ কপি হয়েছে!'); return true; };

    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(lastGeneratedPrompt)
            .then(done)
            .catch(() => fallbackCopy(lastGeneratedPrompt, showAlert));
    }
    return Promise.resolve(fallbackCopy(lastGeneratedPrompt, showAlert));
}

function fallbackCopy(text, showAlert) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
        if (showAlert !== false) alert(ok ? '✅ কপি হয়েছে!' : '❌ কপি করা সম্ভব হয়নি। ম্যানুয়ালি কপি করুন।');
    } catch (err) {
        if (showAlert !== false) alert('❌ কপি করা সম্ভব হয়নি। ম্যানুয়ালি কপি করুন।');
    }
    document.body.removeChild(textArea);
    return ok;
}

// ============================================================
// AI টুলস: প্রম্পট কপি করে AI পেজ খোলা
// ============================================================
function openAI(url) {
    if (!lastGeneratedPrompt) displayResult();
    copyResult(false);
    window.open(url, '_blank');
}

function openGemini() { openAI('https://gemini.google.com/'); }
function openChatGPT() { openAI('https://chat.openai.com/'); }
function openGrok() { openAI('https://grok.com/'); }
function openDeepSeek() { openAI('https://chat.deepseek.com/'); }
function openPerplexity() { openAI('https://www.perplexity.ai/'); }

// ============================================================
// বাটন ডায়নামিক্যালি তৈরি করা
// ============================================================
function createButtons() {
    const container = document.getElementById('button-container');
    if (!container) {
        console.warn('⚠ button-container পাওয়া যায়নি!');
        return;
    }
    if (document.getElementById('dynamicButtonGroup')) return;

    const buttons = [
        { id: 'generateBtn', class: 'btn btn-primary', icon: '📋', text: 'জেনারেট করুন', type: 'submit' },
        { id: 'copyPromptBtn', class: 'btn btn-copy', icon: '📋', text: 'প্রম্পট কপি', type: 'button', action: () => copyResult(true) },
        { id: 'geminiBtn', class: 'btn btn-gemini', icon: '🌟', text: 'Gemini', type: 'button', action: openGemini },
        { id: 'chatgptBtn', class: 'btn btn-chatgpt', icon: '🤖', text: 'ChatGPT', type: 'button', action: openChatGPT },
        { id: 'grokBtn', class: 'btn btn-grok', icon: '⚡', text: 'Grok', type: 'button', action: openGrok },
        { id: 'deepseekBtn', class: 'btn btn-deepseek', icon: '🔍', text: 'DeepSeek', type: 'button', action: openDeepSeek },
        { id: 'perplexityBtn', class: 'btn btn-perplexity', icon: '🔬', text: 'Perplexity', type: 'button', action: openPerplexity }
    ];

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'button-group';
    buttonGroup.id = 'dynamicButtonGroup';

    buttons.forEach(btnData => {
        const btn = document.createElement('button');
        btn.id = btnData.id;
        btn.className = btnData.class;
        btn.type = btnData.type || 'button';
        btn.innerHTML = btnData.icon + ' ' + btnData.text;

        if (btnData.type === 'submit') {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                displayResult();
            });
        } else if (btnData.action) {
            btn.addEventListener('click', btnData.action);
        }

        buttonGroup.appendChild(btn);
    });

    container.appendChild(buttonGroup);
}

// ============================================================
// DOM রেডি হলে সব সেটআপ
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.checkbox-group').forEach(group => {
        group.style.display = 'none';
        group.classList.remove('open');
    });

    document.querySelectorAll('.section-content').forEach(content => {
        content.style.display = 'none';
    });

    const form = document.getElementById('symptomForm');
    if (form) {
        form.addEventListener('submit', function(event) {
            event.preventDefault();
            displayResult();
        });
    }

    createButtons();
    console.log('✅ Symptom Analyzer লোড হয়েছে!');
});
