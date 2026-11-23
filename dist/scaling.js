(() => {
  const input = document.getElementById('scale-input');
  const result = document.getElementById('scale-result');
  const point = document.getElementById('scale-point');
  const formatCompute = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

  function updatePlot() {
    const exponent = Number(input.value);
    const compute = 10 ** exponent;
    const loss = 100 * compute ** -0.05;
    const multiplier = formatCompute.format(compute);
    point.setAttribute('cx', 40 + 290 * exponent / 3);
    point.setAttribute('cy', 18 + (100 - loss) * 100 / 30);
    result.value = multiplier + '× · relative loss ' + loss.toFixed(1);
    input.setAttribute('aria-valuetext', multiplier + ' times compute, relative loss ' + loss.toFixed(1));
  }

  input.addEventListener('input', updatePlot);
  updatePlot();
})();
