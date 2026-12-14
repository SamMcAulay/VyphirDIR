export const CONFIRM_MESSAGE = 'This will be published live and permanently recorded in git history. Continue?';

// Returns a copy of array with item i moved one step in direction (-1 up, 1 down); out-of-range moves are no-ops.
export function moveItem(array, i, direction) {
    const target = i + direction;
    if (target < 0 || target >= array.length) return array;
    const copy = [...array];
    [copy[i], copy[target]] = [copy[target], copy[i]];
    return copy;
}
