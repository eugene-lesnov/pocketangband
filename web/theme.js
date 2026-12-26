const atlasTheme = (() => {
    const key = "__POCKETANGBAND_PROFILE__-theme";
    const system = matchMedia("(prefers-color-scheme: light)");
    const themeColor = document.querySelector('meta[name="theme-color"]');
    let choice;
    try { choice = localStorage.getItem(key); } catch {}

    function apply() {
        const systemTheme = system.matches ? "light" : "dark";
        const theme = choice === "light" || choice === "dark" ? choice : systemTheme;
        document.documentElement.dataset.theme = theme;
        themeColor.content = theme === "light" ? "#e4dfd0" : "#101c29";
        window.dispatchEvent(new Event("atlas-theme-change"));
    }

    system.addEventListener("change", apply);
    window.addEventListener("storage", (event) => {
        if (event.key === key || event.key === null) {
            choice = event.newValue;
            apply();
        }
    });
    apply();

    return {
        get choice() {
            return choice === "light" || choice === "dark" ? choice : "system";
        },
        set(value) {
            choice = value === "system" ? null : value;
            try {
                if (choice === null) localStorage.removeItem(key);
                else localStorage.setItem(key, choice);
            } catch {}
            apply();
        },
    };
})();
