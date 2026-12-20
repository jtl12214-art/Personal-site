import { useState, type FormEvent } from 'react';
import { accessories } from './supportData';

const fields = [
  { key: 'product', label: '문의 제품', hint: '제품을 선택해 주세요.', options: ['FLOW 18', 'PIVOT 27', ...accessories.map((item) => item.name)] },
  { key: 'category', label: '문의 유형', hint: '문의 유형을 선택해 주세요.', options: ['제품 사용', '제품 점검', 'A/S'] },
  { key: 'name', label: '이름', hint: '이름을 입력해 주세요.' },
  { key: 'contact', label: '연락처', hint: '연락 가능한 번호를 입력해 주세요.' },
  { key: 'subject', label: '문의 제목', hint: '문의 제목을 입력해 주세요.' },
  { key: 'message', label: '문의 내용', hint: '제품 모델, 증상, 문의 내용을 자세히 작성해 주세요.' },
];

type Errors = Record<string, string>;

export function validateInquiry(data: FormData) {
  const errors: Errors = {};
  for (const field of fields) {
    if (!String(data.get(field.key) ?? '').trim()) errors[field.key] = field.hint;
  }

  const contact = String(data.get('contact') ?? '').trim();
  if (contact && !/^\+?\d{8,15}$/.test(contact.replace(/[ ()-]/g, '')) &&
      !/^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i.test(contact)) {
    errors.contact = '전화번호 또는 이메일 형식을 확인해 주세요.';
  }

  const files = data.getAll('files').filter((file): file is File => typeof file !== 'string' && !!file.name);
  if (files.length > 3) errors.files = '파일은 최대 3개까지 선택해 주세요.';
  else if (files.some((file) => !/\.(jpe?g|png|webp|pdf)$/i.test(file.name))) errors.files = 'JPG, PNG, WEBP, PDF 파일만 선택해 주세요.';
  else if (files.some((file) => file.size > 10 * 1024 * 1024)) errors.files = '파일당 10MB 이하로 선택해 주세요.';
  if (!data.has('consent')) errors.consent = '개인정보 수집·이용 동의가 필요합니다.';
  return errors;
}

export function InquiryForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [agreed, setAgreed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [fileNames, setFileNames] = useState<string[]>([]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const issues = validateInquiry(new FormData(form));
    setErrors(issues);
    const first = Object.keys(issues)[0];
    setChecked(!first);
    if (first) {
      const target = form.elements.namedItem(first);
      if (target instanceof HTMLElement) target.focus();
    }
  }

  return (
    <form className="support-form" noValidate onSubmit={review} onChange={(event) => {
      setChecked(false);
      const issues = validateInquiry(new FormData(event.currentTarget));
      setErrors((previous) => Object.fromEntries(Object.entries(issues).filter(([key]) => key === 'files' || key in previous)));
    }}>
      <div className="support-form-head">
        <h3>온라인 문의</h3>
        <span><b>*</b> 표시 항목은 필수입니다.</span>
      </div>
      <div className="support-fields">
        {fields.map(({ key, label, hint, options }) => {
          const props = {
            name: key, required: true, 'aria-invalid': !!errors[key],
            'aria-describedby': errors[key] ? 'error-' + key : undefined,
          };
          return (
            <label key={key} className="support-field">
              <span>{label} <b>*</b></span>
              {options ? (
                <select {...props} defaultValue="">
                  <option disabled value="">{hint}</option>
                  {options.map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : key === 'message' ? (
                <textarea {...props} placeholder={hint} />
              ) : (
                <input {...props} type="text" placeholder={hint} title={key === 'contact' ? '전화번호 또는 이메일' : undefined} />
              )}
              {errors[key] && <small role="alert" id={'error-' + key}>{errors[key]}</small>}
            </label>
          );
        })}
      </div>
      <label className="support-upload">
        사진 또는 파일 첨부 <span>(선택)</span>
        <span className="support-picker">
          <strong>문의 관련 이미지 추가</strong>
          JPG, PNG, WEBP, PDF · 최대 3개<br />개별 10MB 이하
          <input
            type="file"
            name="files"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            aria-invalid={!!errors.files}
            aria-describedby={errors.files ? 'error-files' : undefined}
            onChange={(event) => setFileNames(Array.from(event.target.files ?? [], (file) => file.name))}
          />
        </span>
      </label>
      {fileNames.length > 0 && (
        <div className="support-files">
          {fileNames.join(', ')}
          <button type="button" onClick={(event) => {
            const input = event.currentTarget.form?.elements.namedItem('files');
            if (input instanceof HTMLInputElement) input.value = '';
            setFileNames([]);
            setChecked(false);
            setErrors({ ...errors, files: '' });
          }}>첨부 해제</button>
        </div>
      )}
      {errors.files && (
        <small role="alert" id="error-files">
          {errors.files}
        </small>
      )}
      <div className="support-consent">
        <label>
          <input name="consent" type="checkbox" required checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)} />
          개인정보 수집·이용에 동의합니다. <b>(필수)</b>
        </label>
        <p>수집 항목: 이름, 연락처, 문의 내용 및 첨부 이미지 · 이용 목적: 고객 문의 확인 및 답변</p>
        {errors.consent && <small role="alert">{errors.consent}</small>}
      </div>
      <p className="support-policy-label">개인정보 처리방침 확인</p>
      <div className="support-policy">
        <p>수집 항목: 이름, 연락처, 문의 내용 및 첨부파일<br />
          이용 목적: 문의 접수, 서비스 안내 및 답변<br />
          보유 기간 및 관리 방식은 실제 서비스 운영 정책에 따라 적용됩니다.</p>
        <button type="submit" disabled={!agreed} aria-describedby="support-status">문의 접수하기 <span aria-hidden="true">↗</span></button>
      </div>
      <p role="status" id="support-status">
        {checked ? (
          '입력 확인이 완료되었습니다. 실제 접수·전송·저장은 이루어지지 않았습니다.'
        ) : (
          <>
            <span className="support-copy--desktop-tablet-only">
              접수 전 입력 확인용입니다. 문의 내용과 첨부파일은 전송·저장되지 않습니다.
            </span>
            <span className="support-copy--mobile-only">
              접수 전 입력 확인용입니다.
              <br />
              문의 내용과 첨부파일은 전송·저장되지 않습니다.
            </span>
          </>
        )}
      </p>
    </form>
  );
}
