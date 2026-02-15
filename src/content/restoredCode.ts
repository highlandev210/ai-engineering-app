import type { CodeBlock } from './schema';

// The archive cuts these examples off mid-statement. Rebuild the missing
// lines from the lesson’s worked computations and keep complete exports intact.
const additions: Record<string, { ending: string; continuation: string }> = {
  'courses/classical-ml/01': {
    ending: '\nfor',
    continuation: `
for (area,), estimate in zip(new, model.predict(new)):
    print(f"{area} m²: predicted monthly rent {estimate:,.0f} dollars")`,
  },
  'courses/classical-ml/02': {
    ending: 'model = LinearRegression().fit(ar',
    continuation: `model = LinearRegression().fit(area.reshape(-1, 1), rent)
print(f"least squares: slope {model.coef_[0]:.2f}, intercept {model.intercept_:.2f}")

# 3. Gradient descent on centered and scaled floor area
center, scale = area.mean(), area.std()
x = (area - center) / scale
w, b = 0.0, 0.0
for _ in range(20):
    residuals = rent - (w * x + b)
    w += 0.2 * 2 * np.mean(x * residuals)
    b += 0.2 * 2 * residuals.mean()

# Convert the fitted line back to dollars per square metre.
print(f"gradient descent: slope {w / scale:.2f}, intercept {b - w * center / scale:.2f}")

starting_mse = np.mean((rent - (25 * area + 200)) ** 2)
r_squared = model.score(area.reshape(-1, 1), rent)
print(f"starting MSE {starting_mse:,.0f}, fitted R² {r_squared:.3f}")`,
  },
  'courses/classical-ml/03': {
    ending: 'for degree in [0,',
    continuation: `for degree in (0, 1, 3, 5, 7, 9, 11):
    curves[degree] = Polynomial.fit(x_train, y_train, degree)

print("Degree  Train MSE  Validation MSE")
for degree, curve in curves.items():
    print(f"{degree:>6}  {mse(curve, x_train, y_train):>9.3f}  {mse(curve, x_val, y_val):>14.3f}")

winner = min(curves, key=lambda degree: mse(curves[degree], x_val, y_val))
test_mse = mse(curves[winner], x_test, y_test)
print(f"Chosen degree {winner}, test MSE {test_mse:.3f}")`,
  },
};

export function restoreCode(lessonId: string, block: CodeBlock): CodeBlock {
  const addition = additions[lessonId];
  if (!addition || !block.excerpt || !block.text.endsWith(addition.ending)) return block;
  const { excerpt, ...complete } = block;
  return { ...complete, text: block.text.slice(0, -addition.ending.length) + addition.continuation };
}
