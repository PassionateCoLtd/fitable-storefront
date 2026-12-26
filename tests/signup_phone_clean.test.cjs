// 신청창 번호 정리: +82 자동완성이 끝 숫자를 잃지 않는지, 틀린 번호가 통과하지 않는지 (2026-12-26)
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'otb01_signup_form.js'), 'utf8');
const pick = n => { const i = src.indexOf('function ' + n + '('); assert(i > 0, n); return src.slice(i, src.indexOf('\n    }\n', i) + 6); };
const { cleanPhone, formatPhoneDisplay } = new Function(pick('cleanPhone') + pick('formatPhoneDisplay') + 'return {cleanPhone,formatPhoneDisplay}')();
const ok = v => /^010\d{8}$/.test(cleanPhone(v));
for (const v of ['+82 10-1234-5678', '82 010 1234 5678', '+82(0)10-1234-5678', '0082 10 1234 5678', '1012345678', '010-1234-5678', '01012345678']) {
  assert.strictEqual(cleanPhone(v), '01012345678', v); assert.strictEqual(formatPhoneDisplay(v), '010-1234-5678', v);
}
for (const v of ['010123456', '0101234567', '01812345678', '04012345678', '82101234567', '']) assert(!ok(v), v);
for (const full of ['01012345678', '+821012345678', '01010828282']) {   // 한 글자씩 입력
  let s = ''; for (const c of full) s = formatPhoneDisplay(s + c);
  assert.strictEqual(s.replace(/\D/g, ''), full[0] === '+' ? '01012345678' : full, full);
}
assert(src.includes('var rawPhone = cleanPhone(e.phoneInput.value)') && src.includes('if (!/^010\\d{8}$/.test(rawPhone))'));
console.log('ok');
