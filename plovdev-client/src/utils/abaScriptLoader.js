/**
 * Dynamically injects the ABA PayWay checkout plugin script into the DOM
 * and binds the AbaPayway global object to the window scope.
 * 
 * @returns {Promise<boolean>} Resolves true when the script loads successfully, false otherwise.
 */
export const loadAbaScript = () => {
  return new Promise((resolve) => {
    // 1. If AbaPayway is already defined on window, resolve immediately.
    if (typeof window.AbaPayway !== "undefined") {
      resolve(true);
      return;
    }

    // 2. Check if the script tag already exists in the document.
    let script = document.querySelector('script[src*="checkout.payway.com.kh"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://checkout.payway.com.kh/plugins/checkout2-0.js";
      script.async = true;
      document.body.appendChild(script);
    }

    // 3. Poll for the global AbaPayway variable to be defined in script scope
    //    and bind it to window.
    let attempts = 0;
    const maxAttempts = 50; // Wait up to 10 seconds (50 * 200ms)
    const intervalId = setInterval(() => {
      attempts++;
      if (typeof window.AbaPayway !== "undefined") {
        clearInterval(intervalId);
        resolve(true);
      } else if (attempts >= maxAttempts) {
        clearInterval(intervalId);
        resolve(false);
      }
    }, 200);
  });
};
