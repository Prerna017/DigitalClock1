function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const date = now.getDate();
    const month = now.toLocaleString('default', { month: 'long' }).toUpperCase();
    const year = now.getFullYear();
    const day = now.toLocaleString('default', { weekday: 'short' }).toUpperCase();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    // Convert to 12-hour format
    const displayHours = hours % 12 || 12;
    
    // Update clock elements
    document.getElementById('hrs').textContent = displayHours.toString().padStart(2, '0');
    document.getElementById('mins').textContent = minutes.toString().padStart(2, '0');
    document.getElementById('sec').textContent = seconds.toString().padStart(2, '0');
    document.getElementById('am-pm').textContent = ampm;
    
    // Update full date as single string (format: "TH 21 AUGUST 2025")
    const fullDateString = `${day} ${date.toString().padStart(2, '0')} ${month} ${year}`;
    document.getElementById('full-date').textContent = fullDateString;
    
    // Update background based on time of day
    updateBackground(hours);
}

function updateBackground(hour) {
    const body = document.body;
    let backgroundImage;
    
    // Define image arrays for each time period using all available images
    const morningImages = [
        'url("morn 1.avif")',
        'url("mor 2.avif")',
        'url("mor 4.avif")',
        'url("p1.webp")',
        'url("p2.jpg")',
        'url("p3.avif")',
        'url("digi.jpeg")'
    ];
    
    const afternoonImages = [
        'url("mor 2.avif")',
        'url("mor 4.avif")',
        'url("p1.webp")',
        'url("p2.jpg")',
        'url("p3.avif")',
        'url("digi.jpeg")',
        'url("morn 1.avif")'
    ];
    
    const eveningImages = [
        'url("night 1.avif")',
        'url("night 2.avif")',
        'url("night 3.avif")',
        'url("p1.webp")',
        'url("p2.jpg")',
        'url("p3.avif")',
        'url("digi.jpeg")'
    ];
    
    const nightImages = [
        'url("night 1.avif")',
        'url("night 2.avif")',
        'url("night 3.avif")',
        'url("p1.webp")',
        'url("p2.jpg")',
        'url("p3.avif")',
        'url("digi.jpeg")'
    ];
    
    // Random selection function with weighted preference for time-appropriate images
    function getRandomImage(images, hour) {
        // Create a weighted array where time-appropriate images have higher weight
        let weightedImages = [];
        
        images.forEach((image, index) => {
            // Give higher weight to images that match the time period better
            const weight = image.includes('morn') && (hour >= 5 && hour < 12) ? 3 :
                          image.includes('night') && (hour >= 20 || hour < 5) ? 3 :
                          image.includes('mor') && (hour >= 5 && hour < 12) ? 2 :
                          image.includes('night') && (hour >= 17 && hour < 20) ? 2 : 1;
            
            for (let i = 0; i < weight; i++) {
                weightedImages.push(image);
            }
        });
        
        return weightedImages[Math.floor(Math.random() * weightedImages.length)];
    }
    
    if (hour >= 5 && hour < 12) {
        // Morning: 5 AM - 11:59 AM
        backgroundImage = getRandomImage(morningImages, hour);
    } else if (hour >= 12 && hour < 17) {
        // Afternoon: 12 PM - 4:59 PM
        backgroundImage = getRandomImage(afternoonImages, hour);
    } else if (hour >= 17 && hour < 20) {
        // Evening: 5 PM - 7:59 PM
        backgroundImage = getRandomImage(eveningImages, hour);
    } else {
        // Night: 8 PM - 4:59 AM
        backgroundImage = getRandomImage(nightImages, hour);
    }
    
    body.style.backgroundImage = backgroundImage;
}

// Weather API Configuration
const WEATHER_API_KEY = 'dd6c5d9363dbf8d4423a1b1dfabfe94d'; // OpenWeatherMap API key
const WEATHER_UPDATE_INTERVAL = 15 * 60 * 1000; // 15 minutes
let retryCount = 0;
const MAX_RETRIES = 3;

// DOM Elements
const weatherLoading = document.getElementById('weather-loading');
const weatherContent = document.getElementById('weather-content');
const weatherError = document.getElementById('weather-error');
const temperatureElement = document.getElementById('temperature');
const cityElement = document.getElementById('city');
const weatherDescElement = document.getElementById('weather-desc');
const weatherIconElement = document.getElementById('weather-icon');
const retryButton = document.getElementById('retry-weather');

// Weather data cache
let weatherData = null;
let lastWeatherUpdate = 0;

// Weather icon mapping
const weatherIcons = {
    '01d': '☀️', // clear sky (day)
    '01n': '🌙', // clear sky (night)
    '02d': '⛅', // few clouds (day)
    '02n': '☁️', // few clouds (night)
    '03d': '☁️', // scattered clouds
    '03n': '☁️',
    '04d': '☁️', // broken clouds
    '04n': '☁️',
    '09d': '🌧️', // shower rain
    '09n': '🌧️',
    '10d': '🌦️', // rain (day)
    '10n': '🌧️', // rain (night)
    '11d': '⛈️', // thunderstorm
    '11n': '⛈️',
    '13d': '❄️', // snow
    '13n': '❄️',
    '50d': '🌫️', // mist
    '50n': '🌫️'
};

// Initialize weather functionality
function initWeather() {
    showWeatherLoading();
    getLocation();
    
    // Set up retry button
    retryButton.addEventListener('click', () => {
        showWeatherLoading();
        getLocation();
    });
}

// Show loading state
function showWeatherLoading() {
    weatherLoading.style.display = 'flex';
    weatherContent.style.display = 'none';
    weatherError.style.display = 'none';
}

// Show weather content
function showWeatherContent() {
    weatherLoading.style.display = 'none';
    weatherContent.style.display = 'flex';
    weatherError.style.display = 'none';
}

// Show error state with specific error message
function showWeatherError(errorType = 'generic', errorDetails = '') {
    weatherLoading.style.display = 'none';
    weatherContent.style.display = 'none';
    weatherError.style.display = 'flex';
    
    // Update error message based on error type
    const errorMessage = document.querySelector('.weather-error div:nth-child(2)');
    if (errorMessage) {
        switch(errorType) {
            case 'location':
                errorMessage.textContent = 'Location access denied';
                break;
            case 'api':
                errorMessage.textContent = 'Weather service unavailable';
                break;
            case 'network':
                errorMessage.textContent = 'Network connection failed';
                break;
            case 'timeout':
                errorMessage.textContent = 'Request timed out';
                break;
            default:
                errorMessage.textContent = 'Weather unavailable';
        }
        
        if (errorDetails) {
            console.error(`Weather Error (${errorType}):`, errorDetails);
        }
    }
}

// Get user's location using Geolocation API
function getLocation() {
    if (!navigator.geolocation) {
        showWeatherError('location', 'Geolocation API not supported');
        console.error('Geolocation is not supported by this browser.');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            console.log('Location obtained:', latitude, longitude);
            getWeatherData(latitude, longitude);
        },
        (error) => {
            let errorType = 'location';
            let errorMessage = 'Location access failed';
            
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorType = 'location';
                    errorMessage = 'Location permission denied by user';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorType = 'location';
                    errorMessage = 'Location information unavailable';
                    break;
                case error.TIMEOUT:
                    errorType = 'timeout';
                    errorMessage = 'Location request timed out';
                    break;
            }
            
            console.error('Error getting location:', errorMessage, error);
            showWeatherError(errorType, errorMessage);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
        }
    );
}

// Get weather data from OpenWeatherMap API
async function getWeatherData(lat, lon) {
    const currentTime = Date.now();
    
    // Use cached data if available and not expired
    if (weatherData && (currentTime - lastWeatherUpdate) < WEATHER_UPDATE_INTERVAL) {
        updateWeatherDisplay(weatherData);
        return;
    }

    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            let errorType = 'api';
            let errorMessage = `API Error: ${response.status}`;
            
            if (response.status === 401) {
                errorType = 'api';
                errorMessage = 'Invalid API key - Please check your OpenWeatherMap API key';
            } else if (response.status === 429) {
                errorType = 'api';
                errorMessage = 'API rate limit exceeded - Try again later';
            } else if (response.status >= 500) {
                errorType = 'api';
                errorMessage = 'Weather service temporarily unavailable';
            } else if (response.status >= 400) {
                errorType = 'api';
                errorMessage = 'Weather service error';
            }
            
            throw new Error(`${errorMessage} (Status: ${response.status})`);
        }

        const data = await response.json();
        
        // Validate API response
        if (!data.main || !data.weather || !data.weather[0]) {
            throw new Error('Invalid weather data received from API');
        }
        
        // Cache the weather data
        weatherData = data;
        lastWeatherUpdate = currentTime;
        retryCount = 0; // Reset retry count on success
        
        updateWeatherDisplay(data);
    } catch (error) {
        console.error('Error fetching weather data:', error);
        
        // Determine error type
        let errorType = 'api';
        if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
            errorType = 'network';
        } else if (error.message.includes('timeout') || error.message.includes('timed out')) {
            errorType = 'timeout';
        }
        
        // Retry logic
        if (retryCount < MAX_RETRIES) {
            retryCount++;
            console.log(`Retrying weather fetch (attempt ${retryCount}/${MAX_RETRIES})...`);
            setTimeout(() => getWeatherData(lat, lon), 2000 * retryCount); // Exponential backoff
        } else {
            showWeatherError(errorType, error.message);
        }
    }
}

// Update weather display with new data
function updateWeatherDisplay(data) {
    const temp = Math.round(data.main.temp);
    const city = data.name;
    const description = data.weather[0].description;
    const iconCode = data.weather[0].icon;
    const icon = weatherIcons[iconCode] || '🌤️';

    temperatureElement.textContent = `${temp}°C`;
    cityElement.textContent = city;
    weatherDescElement.textContent = description;
    weatherIconElement.textContent = icon;

    showWeatherContent();
    
    // Update background based on weather conditions
    updateBackgroundBasedOnWeather(data.weather[0].main, data.weather[0].icon);
}

// Update background based on weather conditions
function updateBackgroundBasedOnWeather(weatherMain, iconCode) {
    const body = document.body;
    let weatherImages = [];
    
    // Select images based on weather condition
    switch(weatherMain.toLowerCase()) {
        case 'clear':
            weatherImages = iconCode.includes('n') 
                ? ['url("night 1.avif")', 'url("night 2.avif")', 'url("night 3.avif")']
                : ['url("morn 1.avif")', 'url("mor 2.avif")', 'url("mor 4.avif")'];
            break;
        case 'clouds':
            weatherImages = ['url("p1.webp")', 'url("p2.jpg")', 'url("p3.avif")'];
            break;
        case 'rain':
        case 'drizzle':
            weatherImages = ['url("p1.webp")', 'url("p2.jpg")', 'url("digi.jpeg")'];
            break;
        case 'thunderstorm':
            weatherImages = ['url("night 1.avif")', 'url("night 2.avif")', 'url("digi.jpeg")'];
            break;
        case 'snow':
            weatherImages = ['url("p1.webp")', 'url("p2.jpg")', 'url("p3.avif")'];
            break;
        default:
            weatherImages = ['url("morn 1.avif")', 'url("mor 2.avif")', 'url("mor 4.avif")',
                           'url("night 1.avif")', 'url("night 2.avif")', 'url("night 3.avif")',
                           'url("p1.webp")', 'url("p2.jpg")', 'url("p3.avif")', 'url("digi.jpeg")'];
    }
    
    // Randomly select an image from the weather-appropriate list
    const randomImage = weatherImages[Math.floor(Math.random() * weatherImages.length)];
    body.style.backgroundImage = randomImage;
}

// Update clock immediately and then every second
updateClock();
setInterval(updateClock, 1000);

// Initialize weather functionality
initWeather();

// Periodically update weather data
setInterval(() => {
    if (weatherData) {
        const { coord } = weatherData;
        getWeatherData(coord.lat, coord.lon);
    }
}, WEATHER_UPDATE_INTERVAL);
