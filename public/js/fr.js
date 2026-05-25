function calculate() {
    const qty = Number(
        document.getElementById('qty_id').value
    );

    const stack = Number(
        document.getElementById('stack_id').value
    );

    const whole = Math.floor(qty / stack);
    const loose = qty % stack;

    document.getElementById('whole_id').value = whole;
    document.getElementById('loose_id').value = loose;
}