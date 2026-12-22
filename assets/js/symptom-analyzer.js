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
খ. রোগ তীব্র না দীর্ঘমেয়াদি, রোগীর বয়স, লিঙ্গ, শারীরিক গঠন ও মায়াজম বিবেচনা করবে। যে তথ্য দেওয়া হয়নি তা অনুমান করবে না।
গ. এমন কোনো ঔষধ একসাথে দেবে না যা পরস্পরের ক্রিয়ানাশক, শত্রুভাবাপন্ন বা রোগ বৃদ্ধিকারক।
ঘ. রেপার্টরির স্কোর বানিয়ে লিখবে না। কোন লক্ষণের ভিত্তিতে ঔষধ বাছলে তা সংক্ষেপে বলবে।
ঙ. লক্ষণে জরুরি অবস্থার ইঙ্গিত থাকলে পরামর্শ অংশে জরুরি চিকিৎসা নেওয়ার কথা স্পষ্ট লিখবে এবং সতর্কতা অংশে সবার আগে তা উল্লেখ করবে।
চ. রোগীর তথ্যের মধ্যে নাম, ঠিকানা, বয়স বা ফোন নম্বর পেলে হুবহু বসাবে। না পেলে ওই ঘর ফাঁকা রাখবে। তারিখ লিখবে না।

রোগীর লক্ষণসমূহ:
${symptoms}
আউটপুটের ফরম্যাট (হুবহু এই কাঠামো মানবে):
===প্রেসক্রিপশন শুরু===
রোগীর নাম:
ঠিকানা:
বয়স:
ফোন নম্বর:
১. প্রধান হোমিওপ্যাথিক ঔষধ:
২. সহায়ক ঔষধ:
৩. বায়োকেমিক:
৪. পরামর্শ:
৫. রোগ লক্ষণসমূহ:
৬. রোগের সম্ভাব্য নাম:
৭. বিকল্প ঔষধসমূহের তালিকা:
===প্রেসক্রিপশন শেষ===
===চিকিৎসকের জ্ঞাতার্থে শুরু===
৮. নির্বাচিত ঔষধের মূল লক্ষণ:
৯. এলোপ্যাথিক ঔষধ:
১০. ইউনানি ও আয়ুর্বেদ ঔষধ:
১১. সম্ভাব্য রেপার্টরি রুব্রিক:
১২. সতর্কতা:
১৩. প্যাথলজি পরীক্ষা:
===চিকিৎসকের জ্ঞাতার্থে শেষ===

প্রতিটি অংশে যা লিখবে:
১. প্রধান হোমিওপ্যাথিক ঔষধ: প্রথম লাইনে শুধু ঔষধের নাম ও পটেন্সি। তারপর আলাদা লাইনে মাত্রা, দিনে কয়বার, কতদিন, কবে আবার দেখা করতে হবে। শেষে কেন এই ঔষধ বাছা হলো তা সর্বোচ্চ ২ লাইনে।
২. সহায়ক ঔষধ: সত্যিই দরকার হলে নাম, পটেন্সি, মাত্রা ও প্রধান ঔষধের সাথে সম্পর্ক এক লাইনে। দরকার না হলে শুধু লিখবে প্রযোজ্য নয়।
৩. বায়োকেমিক: উপযুক্ত Biochemic salt বা Biocombination এর নাম ও মাত্রা এক লাইনে। দরকার না হলে শুধু লিখবে প্রযোজ্য নয়।
৪. পরামর্শ: অনুমোদিত খাবার, বর্জনীয় খাবার, বিশ্রাম, ব্যায়াম ও জীবনযাপন মিলিয়ে সর্বোচ্চ ৫ লাইন।
৫. রোগ লক্ষণসমূহ: ইনপুটের মূল লক্ষণগুলো সাজিয়ে সর্বোচ্চ ৮ লাইন। সব লক্ষণ আবার লিখবে না।
৬. রোগের সম্ভাব্য নাম: সম্ভাব্য রোগের নাম ও কাছাকাছি বিকল্প সম্ভাবনা মিলিয়ে সর্বোচ্চ ২ লাইন। নিশ্চিত রোগ নির্ণয়ের মতো করে লিখবে না।
৭. বিকল্প ঔষধসমূহের তালিকা: প্রধান ও সহায়ক ঔষধ বাদে ৫টি ঔষধ। প্রতিটি এক লাইনে: ঔষধের নাম, কোন লক্ষণে মেলে, কোথায় মেলে না। কোনোটি প্রধান ঔষধের ক্রিয়ানাশক বা শত্রু হলে পাশে সতর্কতা লিখবে।
৮. নির্বাচিত ঔষধের মূল লক্ষণ: প্রধান ঔষধের প্রধান বৈশিষ্ট্য ও কাছাকাছি ঔষধ থেকে পার্থক্য সর্বোচ্চ ৫ লাইন।
৯. এলোপ্যাথিক ঔষধ: এই অবস্থায় সাধারণত ব্যবহৃত ঔষধের নাম বা শ্রেণি সর্বোচ্চ ৩ লাইন। নির্দিষ্ট ডোজ লিখবে না।
১০. ইউনানি ও আয়ুর্বেদ ঔষধ: প্রচলিত নাম সর্বোচ্চ ৩ লাইন। ডোজ লিখবে না।
১১. সম্ভাব্য রেপার্টরি রুব্রিক: সর্বোচ্চ ৮টি। প্রতিটি এক লাইনে: অধ্যায়, রুব্রিক।
১২. সতর্কতা: জরুরি লক্ষণ, বিশেষজ্ঞের কাছে যাওয়ার প্রয়োজন, আর ঔষধ বাছতে যে গুরুত্বপূর্ণ তথ্য পাওয়া যায়নি, তা সর্বোচ্চ ৪ লাইন। কিছু না থাকলে লিখবে বিশেষ সতর্কতা নেই।
১৩. প্যাথলজি পরীক্ষা: দরকারি পরীক্ষার নাম এক লাইনে। দরকার না হলে লিখবে প্রযোজ্য নয়।

কঠোর নিয়ম:
ক. শিরোনামগুলো হুবহু উপরের মতো লিখবে, প্রতিটি শিরোনাম আলাদা লাইনে। শিরোনামের বানান বদলাবে না।
খ. বোল্ড, ইটালিক, হ্যাশ বা অন্য কোনো Markdown চিহ্ন ব্যবহার করবে না। কোড ব্লক দেবে না।
গ. শুরুতে বা শেষে কোনো ভূমিকা, ব্যাখ্যা বা শুভেচ্ছা লিখবে না। শুধু দুটি অংশ দেবে।
ঘ. প্রেসক্রিপশন অংশ ৩০০০ ক্যারেক্টারের মধ্যে এবং চিকিৎসকের জ্ঞাতার্থে অংশ ৪০০০ ক্যারেক্টারের মধ্যে রাখবে।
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
