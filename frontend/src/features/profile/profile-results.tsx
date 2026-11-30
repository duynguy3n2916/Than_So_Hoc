import { challengePrompts, numberTitle, profileLabels, profileReading } from "../../content/readings/content";
import { Calculation, SourceLinks } from "../../components/ui/source-links";
import { coreKeys, extendedKeys, type ProfileKey, type ProfileResults } from "../../lib/numerology/calculate";

export function ProfileResultsPanel({ result, birthDay }: { result: ProfileResults; birthDay: number }) {
  function card(key: ProfileKey) {
    const entry = result.values[key];
    const master = entry.value === 11 || entry.value === 22 || entry.value === 33;
    const value = key === "birthday" && birthDay !== entry.value ? `${birthDay} / ${entry.value}` : entry.value ?? "—";

    return <article className={`number-card panel ${key === "lifePath" ? "featured-number" : ""}`} key={key}>
      <div className="number-card-header"><div><h3>{profileLabels[key].title}</h3><p>{profileLabels[key].basis}</p></div><strong>{value}</strong></div>
      {key !== "birthday" && entry.value !== null && <h4>{numberTitle(entry.value)}</h4>}
      <p>{profileReading(key, entry.value, birthDay)}</p>
      <Calculation result={entry} sources={["calculation", key, master ? "masters" : "digits"]} />
    </article>;
  }

  return <div className="results-stack">
    <section aria-labelledby="core-title">
      <div className="section-title"><h2 id="core-title">Chỉ số cốt lõi</h2></div>
      <div className="numbers-grid">{coreKeys.map(card)}</div>
    </section>
    <section aria-labelledby="extended-title">
      <div className="section-title"><h2 id="extended-title">Đọc sâu hơn</h2></div>
      <div className="numbers-grid extended-grid">
        {extendedKeys.map(card)}
        <article className="number-card panel">
          <h3>Bài học từ họ tên</h3>
          <p>Các giá trị từ 1 đến 9 vắng mặt khi quy đổi toàn bộ chữ cái trong tên khai sinh.</p>
          {result.lessons.length > 0 ? <ul className="lessons-list">{result.lessons.map((value) => <li key={value}><strong>{value}</strong> {numberTitle(value)}</li>)}</ul> : <p>Họ tên đã có đủ chín giá trị.</p>}
          <Calculation result={{ value: null, steps: [`Giá trị có trong tên. ${result.usedValues.join(", ")}.`, `Giá trị vắng mặt. ${result.lessons.join(", ") || "Không có"}.`] }} sources={["calculation", "digits"]} />
        </article>
      </div>
    </section>
    <section aria-labelledby="pinnacles-title">
      <div className="section-title"><h2 id="pinnacles-title">4 Đỉnh cao</h2></div>
      <div className="timeline">{result.pinnacles.map(({ value, age, step }, i) => <article className="panel timeline-card" key={i}>
        <span className="timeline-number">{value}</span><h3>Đỉnh cao {i + 1}</h3>
        <p className="timeline-age">{age}</p><p>{numberTitle(value)} là chủ đề để nhìn lại cơ hội và lựa chọn trong giai đoạn này.</p>
        <Calculation result={{ value, steps: [step, "Đỉnh cao đầu tiên chuyển ở mốc 36 trừ Số chủ đạo rút gọn. Hai Đỉnh cao tiếp theo kéo dài 9 năm mỗi giai đoạn."] }} sources={["calculation", value > 9 ? "masters" : "digits"]} />
      </article>)}</div>
    </section>
    <section aria-labelledby="challenges-title">
      <div className="section-title"><h2 id="challenges-title">4 Thử thách</h2><p>Các khoảng tuổi là ước lượng và có thể chồng lấn.</p></div>
      <div className="timeline">{result.challenges.map(({ value, age, step }, i) => <article className="panel timeline-card" key={i}>
        <span className="timeline-number">{value}</span><h3>Thử thách {i + 1}</h3>
        <p className="timeline-age">{age}</p><p>{challengePrompts[value]}</p>
        <Calculation result={{ value, steps: ["Rút gọn riêng ngày, tháng và năm sinh về một chữ số. Lấy trị tuyệt đối của hiệu theo từng Thử thách.", step] }} sources={["calculation"]} />
      </article>)}</div>
      <SourceLinks ids={["calculation"]} />
    </section>
  </div>;
}
