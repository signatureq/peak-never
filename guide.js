(() => {
  const section = document.getElementById("guide");
  if (!section) return;

  section.innerHTML = `
    <div class="shell guide-layout">
      <div class="guide-intro">
        <h2 class="section-title" id="guide-title">Размеры и заказ</h2>
        <p>Положите свою любимую флиску или брюки на ровную поверхность и сравните с замерами PEAK NEVER. Для обхвата умножьте ширину вещи на два.</p>
      </div>
      <div class="guide-questions">
        <details class="guide-question" id="size-top">
          <summary>Как сидят флиски?</summary>
          <div class="guide-answer">
            <p>Обе модели унисекс, в одном размере оверсайз. Замеры сняты с готовых изделий.</p>
            <table>
              <caption>Замеры флисок, см</caption>
              <thead>
                <tr><th scope="col">Замер</th><th scope="col">Короткая молния</th><th scope="col">Полная молния</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row">Длина по спинке от горловины</th><td>67</td><td>67</td></tr>
                <tr><th scope="row">Обхват по груди</th><td>136</td><td>136</td></tr>
                <tr><th scope="row">Обхват по низу изделия</th><td>130</td><td>130</td></tr>
                <tr><th scope="row">Длина рукава от плечевого шва</th><td>50</td><td>50</td></tr>
                <tr><th scope="row">Длина плеча</th><td>28,5</td><td>28</td></tr>
              </tbody>
            </table>
          </div>
        </details>
        <details class="guide-question" id="size-pants">
          <summary>Как выбрать размер брюк?</summary>
          <div class="guide-answer">
            <p>У брюк два размера — M (46–48) и L (48–50). Сравните длину и обхваты со своими брюками.</p>
            <table>
              <caption>Замеры брюк, см</caption>
              <thead>
                <tr><th scope="col">Замер</th><th scope="col">M (46–48)</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row">Длина по боковому шву</th><td>114</td></tr>
                <tr><th scope="row">Обхват по талии</th><td>70–106</td></tr>
                <tr><th scope="row">Обхват по бёдрам</th><td>114</td></tr>
              </tbody>
            </table>
            <p>Точные замеры L можно уточнить при заказе.</p>
          </div>
        </details>
        <details class="guide-question" id="how-to-order">
          <summary>Как узнать цену и заказать?</summary>
          <div class="guide-answer">
            <p>Выберите модель и цвет в каталоге, а для костюма ещё и размер брюк. Добавьте вещи в «Мой выбор».</p>
            <p data-order-instruction></p>
            <button type="button" class="guide-selection">Мой выбор</button>
          </div>
        </details>
      </div>
    </div>`;

  const instruction = section.querySelector("[data-order-instruction]");
  const updateOrderInstruction = () => {
    instruction.textContent = window.PEAK?.settings?.telegram
      ? "Из списка можно перейти в Telegram и отправить свой выбор бренду. Цену, наличие и доставку уточните в переписке."
      : "Откройте список и скопируйте выбранные вещи, чтобы отправить их бренду в переписке. Там можно уточнить цену, наличие и доставку.";
  };
  updateOrderInstruction();
  section.querySelector("#how-to-order").addEventListener("toggle", updateOrderInstruction);
  section.querySelector(".guide-selection").addEventListener("click", () => window.openSelection());

  function openLinkedQuestion() {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target?.matches("#guide .guide-question")) target.open = true;
  }
  openLinkedQuestion();
  window.addEventListener("hashchange", openLinkedQuestion);
})();
