import { useRef, useState, type FormEvent } from 'react';

const PRIVACY_DIALOG_ID = 'partnership-privacy-dialog';

const ALLOWED_FILE_PATTERN = /\.(jpe?g|png|webp|pdf|docx?|hwp|txt)$/i;
const BLOCKED_FILE_PATTERN = /\.(exe|msi|bat|cmd|sh|js|mjs|cjs|html?|php|jar|apk|dmg|vbs|ps1)$/i;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 3;

type Errors = Record<string, string>;

function trimmed(value: FormDataEntryValue | null): string {
  return String(value ?? '').trim();
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value: string): boolean {
  const normalized = value.replace(/[ ()-]/g, '');
  return /^\+?\d{8,15}$/.test(normalized);
}

export function validatePartnership(data: FormData): Errors {
  const errors: Errors = {};

  if (!trimmed(data.get('organization'))) {
    errors.organization = '기업명 또는 기관명을 입력해 주세요.';
  }
  if (!trimmed(data.get('contactName'))) {
    errors.contactName = '담당자명을 입력해 주세요.';
  }

  const email = trimmed(data.get('email'));
  if (email && !isValidEmail(email)) {
    errors.email = '이메일 형식을 확인해 주세요.';
  }

  const phone = trimmed(data.get('phone'));
  if (!phone) {
    errors.phone = '연락처를 입력해 주세요.';
  } else if (!isValidPhone(phone)) {
    errors.phone = '연락처 형식을 확인해 주세요.';
  }

  if (!trimmed(data.get('subject'))) {
    errors.subject = '제목을 입력해 주세요.';
  }
  if (!trimmed(data.get('message'))) {
    errors.message = '문의 내용을 입력해 주세요.';
  }

  const files = data.getAll('files').filter((file): file is File => file instanceof File && !!file.name);
  if (files.length > MAX_FILES) {
    errors.files = `파일은 최대 ${MAX_FILES}개까지 선택해 주세요.`;
  } else {
    for (const file of files) {
      if (BLOCKED_FILE_PATTERN.test(file.name)) {
        errors.files = '허용되지 않는 파일 형식입니다.';
        break;
      }
      if (!ALLOWED_FILE_PATTERN.test(file.name)) {
        errors.files = 'JPG, PNG, WEBP, PDF, DOC, DOCX, HWP, TXT 파일만 선택해 주세요.';
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.files = '파일당 10MB 이하로 선택해 주세요.';
        break;
      }
    }
  }

  if (!data.has('consent')) {
    errors.consent = '개인정보 수집·이용 동의가 필요합니다.';
  }

  return errors;
}

export function PartnershipForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [agreed, setAgreed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const issues = validatePartnership(new FormData(form));
    setErrors(issues);
    const first = Object.keys(issues)[0];
    setChecked(!first);
    if (first) {
      const target = form.elements.namedItem(first);
      if (target instanceof HTMLElement) target.focus();
    }
  }

  function clearFiles() {
    if (fileInputRef.current) fileInputRef.current.value = '';
    setFileNames([]);
    setChecked(false);
    setErrors((previous) => {
      const next = { ...previous };
      delete next.files;
      return next;
    });
  }

  return (
    <form className="partnership-form" noValidate onSubmit={review} onChange={(event) => {
      setChecked(false);
      const issues = validatePartnership(new FormData(event.currentTarget));
      setErrors((previous) =>
        Object.fromEntries(
          Object.entries(issues).filter(([key]) => key === 'files' || key in previous),
        ),
      );
    }}>
      <header className="partnership-form__head">
        <div>
          <h2>사업 · 제휴문의</h2>
          <p>사업·제휴 관련 내용을 아래 양식에 작성해 주세요.</p>
        </div>
        <span className="partnership-form__required-note">
          <b>*</b> 필수 입력
        </span>
      </header>

      <div className="partnership-form__fields">
        <label className="partnership-field">
          <span>
            기업명 / 기관명 <b>*</b>
          </span>
          <input
            name="organization"
            type="text"
            required
            placeholder="기업명 또는 기관명을 입력해 주세요."
            aria-invalid={!!errors.organization}
            aria-describedby={errors.organization ? 'error-organization' : undefined}
          />
          {errors.organization && (
            <small role="alert" id="error-organization">
              {errors.organization}
            </small>
          )}
        </label>

        <label className="partnership-field">
          <span>
            담당자명 <b>*</b>
          </span>
          <input
            name="contactName"
            type="text"
            required
            placeholder="담당자명을 입력해 주세요."
            aria-invalid={!!errors.contactName}
            aria-describedby={errors.contactName ? 'error-contactName' : undefined}
          />
          {errors.contactName && (
            <small role="alert" id="error-contactName">
              {errors.contactName}
            </small>
          )}
        </label>

        <label className="partnership-field">
          <span>이메일</span>
          <input
            name="email"
            type="email"
            placeholder="이메일을 입력해 주세요."
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'error-email' : undefined}
          />
          {errors.email && (
            <small role="alert" id="error-email">
              {errors.email}
            </small>
          )}
        </label>

        <label className="partnership-field">
          <span>
            연락처 <b>*</b>
          </span>
          <input
            name="phone"
            type="tel"
            required
            placeholder="연락처를 입력해 주세요."
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'error-phone' : undefined}
          />
          {errors.phone && (
            <small role="alert" id="error-phone">
              {errors.phone}
            </small>
          )}
        </label>

        <label className="partnership-field partnership-field--full">
          <span>
            문의 제목 <b>*</b>
          </span>
          <input
            name="subject"
            type="text"
            required
            placeholder="제목을 입력해 주세요."
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? 'error-subject' : undefined}
          />
          {errors.subject && (
            <small role="alert" id="error-subject">
              {errors.subject}
            </small>
          )}
        </label>

        <label className="partnership-field partnership-field--full">
          <span>
            문의 내용 <b>*</b>
          </span>
          <textarea
            name="message"
            required
            placeholder="사업 및 제휴 제안 내용을 자유롭게 작성해 주세요."
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? 'error-message' : undefined}
          />
          {errors.message && (
            <small role="alert" id="error-message">
              {errors.message}
            </small>
          )}
        </label>
      </div>

      <div className="partnership-upload">
        <span className="partnership-upload__label">첨부파일</span>
        <div className="partnership-upload__row">
          <p className="partnership-upload__name" aria-live="polite">
            {fileNames.length > 0 ? fileNames.join(', ') : '선택된 파일 없음'}
          </p>
          <div className="partnership-upload__actions">
            {fileNames.length > 0 && (
              <button type="button" className="partnership-upload__clear" onClick={clearFiles}>
                제거
              </button>
            )}
            <button
              type="button"
              className="partnership-upload__button"
              onClick={() => fileInputRef.current?.click()}
            >
              파일 선택
            </button>
          </div>
        </div>
        <p className="partnership-upload__hint">
          JPG, PNG, WEBP, PDF, DOC, DOCX, HWP, TXT · 최대 3개 · 개별 10MB 이하
        </p>
        <input
          ref={fileInputRef}
          type="file"
          name="files"
          multiple
          tabIndex={-1}
          className="partnership-upload__input"
          accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.hwp,.txt"
          onChange={(event) => {
            setFileNames(Array.from(event.target.files ?? [], (file) => file.name));
            setChecked(false);
          }}
        />
      </div>
      {errors.files && (
        <small className="partnership-form__error-block" role="alert">
          {errors.files}
        </small>
      )}

      <div className="partnership-consent">
        <label className="partnership-consent__check">
          <input
            name="consent"
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          <span>
            개인정보 수집 및 이용 동의 <b>*</b>
          </span>
        </label>
        <button
          type="button"
          className="partnership-consent__view"
          aria-controls={PRIVACY_DIALOG_ID}
          onClick={() => {
            const dialog = document.getElementById(PRIVACY_DIALOG_ID);
            if (dialog instanceof HTMLDialogElement) dialog.showModal();
          }}
        >
          내용 보기
        </button>
        {errors.consent && (
          <small className="partnership-form__error-block" role="alert">
            {errors.consent}
          </small>
        )}
      </div>

      <dialog id={PRIVACY_DIALOG_ID} className="partnership-privacy" aria-labelledby="partnership-privacy-title">
        <h3 id="partnership-privacy-title">개인정보 수집 및 이용 안내</h3>
        <p>
          <strong>수집 목적</strong>
          <br />
          사업·제휴 문의 접수, 검토 및 담당자 회신
        </p>
        <p>
          <strong>수집 항목</strong>
          <br />
          기업명·기관명, 담당자명, 이메일(선택), 연락처, 문의 제목·내용, 첨부파일(선택)
        </p>
        <p>
          <strong>보유·이용 기간</strong>
          <br />
          문의 처리 완료 후 관련 법령 및 내부 정책에 따른 기간(운영 정책 확정 시 별도 고지 예정)
        </p>
        <form method="dialog">
          <button type="submit">닫기</button>
        </form>
      </dialog>

      <div className="partnership-submit">
        <button type="submit" disabled={!agreed} aria-describedby="partnership-status">
          문의하기
          <span aria-hidden="true"> →</span>
        </button>
      </div>

      <p role="status" id="partnership-status" className="partnership-status">
        {checked
          ? '입력 확인이 완료되었습니다. 실제 접수·전송·저장은 이루어지지 않았습니다.'
          : '제출 전 입력 확인용입니다. 문의 내용과 첨부파일은 서버로 전송되지 않습니다.'}
      </p>
    </form>
  );
}