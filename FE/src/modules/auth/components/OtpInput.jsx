import { useEffect, useRef } from "react";

function OtpInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  autoFocus = true,
  focusTrigger = 0,
}) {
  const inputRefs = useRef([]);

  const digits = Array.from({ length }, (_, index) => value[index] || "");

  useEffect(() => {
    if (!disabled && (autoFocus || focusTrigger > 0)) {
      const id = requestAnimationFrame(() => {
        inputRefs.current[0]?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [autoFocus, disabled, focusTrigger]);

  const updateAt = (nextDigits) => {
    onChange(nextDigits.join("").slice(0, length));
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const nextDigits = [...digits];
      nextDigits[index] = "";
      updateAt(nextDigits);
      return;
    }

    // Handle multi-character input (e.g. autofill / fast typing)
    const chars = raw.slice(0, length - index).split("");
    const nextDigits = [...digits];
    chars.forEach((char, offset) => {
      nextDigits[index + offset] = char;
    });
    updateAt(nextDigits);

    const nextIndex = Math.min(index + chars.length, length - 1);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = "";
        updateAt(nextDigits);
      } else if (index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = "";
        updateAt(nextDigits);
        inputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
      return;
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;

    const nextDigits = Array.from({ length }, (_, i) => pasted[i] || "");
    updateAt(nextDigits);

    const focusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div className="flex items-center justify-between gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          aria-label={`Mã OTP số ${index + 1}`}
          className="h-11 w-11 rounded-lg border border-gray-300 text-center text-lg font-semibold text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:h-12 sm:w-12"
        />
      ))}
    </div>
  );
}

export default OtpInput;

