import { useState, type FormEvent } from "react";
import { namePartLabels, normalizedLetters, splitName, validName, validNameParts, type NameParts } from "../../lib/numerology/calculate";
import { formatISODate, parseBirthDate, vietnamToday, type CivilDate } from "../../lib/numerology/date";
import { topics } from "../../content/readings/content";

/** Tự chèn dấu "/" khi người dùng chỉ gõ số, ví dụ 12041999 → 12/04/1999. */
export function formatBirthInput(value: string) {
  const slashes = [...value].flatMap((char, index) => char === "/" ? [index] : []);
  if (!/^[\d/]*$/.test(value) || slashes.some((index) => index !== 2 && index !== 5)) return value;
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
}

export type ProfileInput = { name: string; birthText: string; parts: NameParts; consonantY: number[]; birth: CivilDate };
const nameKeys = ["surname", "middle", "given"] as const;

export const mainTopicIds = topics.slice(0, 4).map((topic) => topic.id);

export function ProfileForm({ initial, onSubmit }: { initial?: ProfileInput; onSubmit: (input: ProfileInput) => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [birthText, setBirthText] = useState(initial?.birthText ?? "");
  const [editedParts, setEditedParts] = useState<NameParts | null>(initial?.parts ?? null);
  const [consonantY, setConsonantY] = useState<number[]>(initial?.consonantY ?? []);
  const [errors, setErrors] = useState({ name: "", date: "", parts: "" });
  const [nameSettingsOpen, setNameSettingsOpen] = useState(false);
  const parts = editedParts ?? splitName(name);
  const letters = normalizedLetters(name);
  const yPositions = [...letters].flatMap((letter, index) => letter === "Y" ? [index] : []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const birth = parseBirthDate(birthText);
    const nameError = validName(name) ? "" : "Nhập họ tên bằng chữ, ví dụ Nguyễn Minh An.";
    let dateError = "";
    if (!birth) dateError = "Nhập ngày sinh hợp lệ theo dạng DD/MM/YYYY.";
    else if (formatISODate(birth) > formatISODate(vietnamToday())) dateError = "Ngày sinh cần là hôm nay hoặc một ngày trước đó.";
    const partsError = !nameError && !validNameParts(name, parts) ? "Giữ nguyên thứ tự và cách viết của họ tên ở trên khi chia tên." : "";
    setErrors({ name: nameError, date: dateError, parts: partsError });
    if (partsError) setNameSettingsOpen(true);
    if (!birth || nameError || dateError || partsError) return;
    onSubmit({ name: name.trim().replace(/\s+/g, " "), birthText, parts, consonantY, birth });
  }

  return <form className="birth-form" onSubmit={submit} noValidate>
    <div className="form-row">
    <div className="field field-name">
    <label htmlFor="birth-name">Họ tên khai sinh</label>
    <input id="birth-name" autoComplete="name" maxLength={120} placeholder="Nguyễn Minh An" value={name}
      aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "error-name" : undefined}
      onChange={(event) => { setName(event.target.value); setEditedParts(null); setConsonantY([]); }} />
    {errors.name && <p id="error-name" className="error" role="alert">{errors.name}</p>}
    </div>
    <div className="field field-date">
    <label htmlFor="birth-date">Ngày sinh dương lịch</label>
    <input id="birth-date" placeholder="DD/MM/YYYY" autoComplete="bday" inputMode="numeric" maxLength={10} value={birthText}
      aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? "error-date" : undefined} onChange={(event) => setBirthText(formatBirthInput(event.target.value))} />
    {errors.date && <p id="error-date" className="error" role="alert">{errors.date}</p>}
    </div>
    <button className="button primary" type="submit">Xem bản đồ</button>
    </div>
    <details className="name-settings" open={nameSettingsOpen} onToggle={(event) => setNameSettingsOpen(event.currentTarget.open)}>
      <summary>Tùy chỉnh cách tách tên</summary>
      <div className="name-parts">
        {namePartLabels(parts).map(({ label, text }, index) => <label key={label}>
          {label}
          <input value={text} maxLength={120} onChange={(event) => setEditedParts({ ...parts, [nameKeys[index]]: event.target.value })} />
        </label>)}
      </div>
      {errors.parts && <p className="error" role="alert">{errors.parts}</p>}
      <p>Mặc định, Y được tính là nguyên âm theo quy ước tên tiếng Việt. Với tên có cách phát âm khác, bạn có thể đánh dấu từng chữ Y được dùng làm phụ âm.</p>
      {yPositions.map((index, occurrence) => <label key={index} className="checkbox-row">
        <input type="checkbox" checked={consonantY.includes(index)} onChange={(event) => setConsonantY(event.target.checked ? [...consonantY, index] : consonantY.filter((position) => position !== index))} />
        Chữ Y thứ {occurrence + 1} là phụ âm
      </label>)}
    </details>
    <p className="privacy-note mono">Họ tên và ngày sinh chỉ ở lại trên thiết bị của bạn</p>
  </form>;
}
