// Return the perimeter numbers in each facet's native drawing order.
export function doubleEdwardianBayNumbers(groups) {
  let nextBay = 1;
  const numbers = {};
  for (const side of ['left', 'front', 'right', 'rear']) {
    const group = groups.find(facet => facet.id === side);
    if (!group) continue;
    const bays = Array.from({ length: group.centresMM.length + 1 }, () => nextBay++);
    numbers[side] = side === 'right' || side === 'rear' ? bays.reverse() : bays;
  }
  return numbers;
}
