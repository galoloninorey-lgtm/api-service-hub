const checkBtn = document.getElementById("checkBtn");
const cityInput = document.getElementById("cityInput");
const dateInput = document.getElementById("dateInput");
const weatherResult = document.getElementById("weatherResult");
const forecastResult = document.getElementById("forecastResult");
const forecastCards = document.getElementById("forecastCards");
const locName = document.getElementById("locName");
const dateText = document.getElementById("dateText");
const icon = document.getElementById("icon");
const description = document.getElementById("description");
const temp = document.getElementById("temp");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");

const weatherCodes = {
    0: ["Clear sky", "☀️"],
    1: ["Mainly clear", "🌤️"],
    2: ["Partly cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Fog", "🌫️"],
    48: ["Depositing rime fog", "🌫️"],
    51: ["Drizzle: light", "🌦️"],
    53: ["Drizzle: moderate", "🌦️"],
    55: ["Drizzle: dense", "🌧️"],
    56: ["Freezing drizzle: light", "🌧️❄️"],
    57: ["Freezing drizzle: dense", "🌧️❄️"],
    61: ["Rain: slight", "🌧️"],
    63: ["Rain: moderate", "🌧️"],
    65: ["Rain: heavy", "🌧️"],
    66: ["Freezing rain: light", "🌧️❄️"],
    67: ["Freezing rain: heavy", "🌧️❄️"],
    71: ["Snow fall: slight", "🌨️"],
    73: ["Snow fall: moderate", "🌨️"],
    75: ["Snow fall: heavy", "🌨️"],
    77: ["Snow grains", "🌨️"],
    80: ["Rain showers: slight", "🌦️"],
    81: ["Rain showers: moderate", "🌦️"],
    82: ["Rain showers: violent", "🌧️"],
    85: ["Snow showers: slight", "🌨️"],
    86: ["Snow showers: heavy", "🌨️"],
    95: ["Thunderstorm: slight", "⛈️"],
    96: ["Thunderstorm with slight hail", "⛈️❄️"],
    99: ["Thunderstorm with heavy hail", "⛈️❄️"]
};

checkBtn.addEventListener("click", async () => {
    const city = cityInput.value.trim();
    const date = dateInput.value;

    if (!city) return alert("Please enter a city.");

    try {
        const coords = await getCoordinates(city);
        fetchWeather(coords.lat, coords.lon, date || null);
    } catch {
        alert("Could not find city.");
    }
});

async function getCoordinates(city) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (!data[0]) throw new Error("City not found");
    return { lat: data[0].lat, lon: data[0].lon };
}

async function fetchWeather(lat, lon, date = null) {
    weatherResult.classList.add("hidden");
    forecastResult.classList.add("hidden");
    forecastCards.innerHTML = "";

    let url = date
        ? `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${date}&end_date=${date}&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto&daily=temperature_2m_max,temperature_2m_min,weathercode`
        : (() => {
            const today = new Date();
            const endDate = new Date();
            endDate.setDate(today.getDate() + 3);
            const startStr = today.toISOString().split("T")[0];
            const endStr = endDate.toISOString().split("T")[0];
            return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto&start_date=${startStr}&end_date=${endStr}`;
        })();

    const resp = await fetch(url);
    const data = await resp.json();

    if (date) {
        const w = data.daily;
        locName.textContent = cityInput.value;
        dateText.textContent = `(${date})`;
        const code = w.weathercode[0];
        icon.style.display = "flex";
        icon.textContent = weatherCodes[code][1];
        description.textContent = `${weatherCodes[code][0]}`;
        temp.textContent = w.temperature_2m_max[0];
        humidity.textContent = "-";
        windSpeed.textContent = "-";
        weatherResult.classList.remove("hidden");
    } else {
        const w = data.daily;
        locName.textContent = cityInput.value;
        dateText.textContent = "(Today)";
        const code = w.weathercode[0];
        icon.style.display = "flex";
        icon.textContent = weatherCodes[code][1];
        description.textContent = `${weatherCodes[code][0]}`;
        temp.textContent = w.temperature_2m_max[0];
        humidity.textContent = "-";
        windSpeed.textContent = "-";
        weatherResult.classList.remove("hidden");

        forecastResult.classList.remove("hidden");
        for (let i = 1; i < w.time.length; i++) {
            const code = w.weathercode[i];
            const card = document.createElement("div");
            card.className = "forecast-card";
            card.innerHTML = `
                <div class="weather-icon">${weatherCodes[code][1]}</div>
                <h4>${w.time[i]}</h4>
                <p>${weatherCodes[code][0]}</p>
                <p>Max: ${w.temperature_2m_max[i]}°C</p>
                <p>Min: ${w.temperature_2m_min[i]}°C</p>
            `;
            forecastCards.appendChild(card);
        }
    }
}
