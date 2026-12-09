---
title: Working with the web
summary: Understand HTTP requests and responses, and call a JSON web API from Python with httpx, including errors, timeouts, POST and async.
---

## 🎯 Goal

Most real programs talk to other programs over the internet: they ask for a weather forecast, send an order or load data for a page. This talk uses a standard called HTTP, and Python can do it in a few lines.

In this lesson you will learn:

- explain requests, responses, methods and status codes
- call a JSON API with `httpx` and read the answer
- handle bad status codes, network errors and timeouts
- send data with `POST` and reuse a connection with `Client`
- turn the JSON of an API into a dataclass

## 📖 Explanation

### HTTP basics

**HTTP** is the language that web browsers and servers use. A **client** (your browser, or your Python program) sends a **request**. A **server** (a program on another computer) sends back a **response**. Each request gets exactly one response.

A request has:

- a **method**, which says what you want to do
- a **URL**, which says where, for example `https://api.open-meteo.com/v1/forecast?latitude=38.7`
- **headers**: extra facts such as `Content-Type`
- an optional **body**: the data you send

A response has a **status code** (a number for the result), headers and usually a body. The two methods you need first:

- **`GET`** asks for data and changes nothing on the server. Opening a web page is a `GET`.
- **`POST`** sends data to the server, to create something or start an action. The data goes in the body.

The status code tells you if the request worked. The first digit gives the group:

| Group | Meaning | Common codes |
|---|---|---|
| 2xx | success | `200` OK, `201` Created |
| 3xx | redirect: look somewhere else | `301` Moved Permanently |
| 4xx | your request was wrong | `400` Bad Request, `401` Unauthorized, `404` Not Found |
| 5xx | the server failed | `500` Internal Server Error, `503` Service Unavailable |

APIs usually send their data as **JSON**, the format from lesson 1.26, in the body of the response. Lesson 4.01 returns to HTTP and how to design an API. Here we only use one.

### Installing httpx

`httpx` is a library that is not part of Python, so you install it. In a project managed with uv (lesson 2.14):

```bash
uv add httpx
```

In a plain virtual environment (lesson 1.02), with the environment active:

```bash
pip install httpx
```

This lesson uses httpx 0.29. All the web services below are free and need no account or key. They are other people's servers: if one is down or changes, your result differs from the output shown here.

### Your first request

We ask Open-Meteo's geocoding service, which finds a place by name:

```python
import httpx

response = httpx.get(
    "https://geocoding-api.open-meteo.com/v1/search",
    params={"name": "Lisbon", "count": 1},
    timeout=10,
)

print(response.status_code)  # 200
print(response.headers["content-type"])
print(response.url)

data = response.json()
place = data["results"][0]
print(place["name"], place["country"], place["country_code"])
print(place["timezone"])
```

Output:

```text
200
application/json; charset=utf-8
https://geocoding-api.open-meteo.com/v1/search?name=Lisbon&count=1
Lisbon Portugal PT
Europe/Lisbon
```

What happens here:

- `httpx.get(url, params=..., timeout=...)` sends a `GET` request and waits for the response.
- `params` is a dictionary that httpx turns into the query string `?name=Lisbon&count=1`, with special characters escaped. Always use `params` instead of building the URL with an f-string.
- `response.status_code` is the number, and `response.headers` works like a dictionary.
- `response.json()` reads the body as JSON and returns normal Python dictionaries and lists. **Call it with parentheses.**

The API returns many more fields (population, elevation, region names). We print only the ones we need. To learn what an API offers, read its documentation.

### Errors: status codes, network failures and timeouts

Two kinds of things can go wrong, and httpx shows them in two different ways.

First, the server answers, but with an error code such as `400` or `404`. httpx does **not** raise an error for this: you get a normal `response`. Call `response.raise_for_status()` to turn a 4xx or 5xx status into an `httpx.HTTPStatusError`. It does nothing for 2xx.

Second, no answer arrives at all: no internet, a wrong host name, or a server that is too slow. This raises `httpx.RequestError` or one of its subclasses. A **timeout** is the maximum time to wait. httpx waits 5 seconds by default, but it is good to set it on purpose, because a program without a timeout can hang for ever. A timeout raises `httpx.TimeoutException`, which is a kind of `RequestError`.

```python
import httpx

try:
    response = httpx.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": 999,
            "longitude": 0,
            "daily": "temperature_2m_max",
        },
        timeout=10,
    )
    response.raise_for_status()
except httpx.HTTPStatusError as error:
    print("bad status:", error.response.status_code)
    print(error.response.json()["reason"])
except httpx.RequestError as error:
    print("could not connect:", type(error).__name__)
```

Output:

```text
bad status: 400
Latitude must be in range of -90 to 90°. Given: 999.0.
```

A latitude of 999 is impossible, so the server answers `400`. `error.response` is the response, so you can still read the explanation the server sent. The `except` clauses work as in lesson 1.19. If the computer were offline, the second one would print `could not connect: ConnectError`.

:::tip
Put `raise_for_status()` right after every request, so a failed request stops at once and you don't try to read data that isn't there.
:::

### Sending data with POST

For `POST`, pass your data with `json=`. httpx turns the dictionary into JSON and sets the `Content-Type: application/json` header for you. To try it without a real API, we use `httpbin.org`, a test service that sends your request back:

```python
import httpx

trip = {"city": "Faro", "nights": 3}
response = httpx.post("https://httpbin.org/post", json=trip, timeout=10)

print(response.status_code)  # 200
print(response.json()["json"])
print(response.request.headers["content-type"])
```

Output:

```text
200
{'city': 'Faro', 'nights': 3}
application/json
```

The service answers with a JSON object. Its `"json"` field holds the data we sent. A real API would create a record and usually answer `201` Created. Many APIs need a key or a token to prove who you are (authentication). You send it in a header, and the API's documentation tells you how.

### A Client for several requests

Every `httpx.get()` opens a new connection. When you make several requests to the same server, create one `Client`. It keeps the connection open, so the following requests are faster, and it keeps your settings (such as the timeout) in one place:

```python
import httpx

with httpx.Client(timeout=10) as client:
    for city in ["Lisbon", "Porto", "Rome"]:
        response = client.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": city, "count": 1},
        )
        response.raise_for_status()
        place = response.json()["results"][0]
        print(f"{place['name']}: {place['country']}")
```

Output:

```text
Lisbon: Portugal
Porto: Portugal
Rome: Italy
```

The `with` block (lesson 2.09) closes the connection at the end. `client.get()` takes the same arguments as `httpx.get()`.

### From JSON to a dataclass

`response.json()` gives you dictionaries, and a typo in a key such as `place["contry"]` only fails when the line runs. Converting the JSON into a dataclass (lesson 2.05) once, near the request, gives the rest of your code named fields and type hints (lesson 2.11):

```python
import json
from dataclasses import dataclass


@dataclass
class Place:
    name: str
    country: str
    latitude: float
    longitude: float


# the text of a response body, as the server sent it
body = '{"name": "Lisbon", "country": "Portugal", "lat": 38.7, "lon": -9.1}'
data = json.loads(body)
place = Place(data["name"], data["country"], data["lat"], data["lon"])
print(place.country)  # Portugal
```

You pick the fields you need and ignore the rest. The next section does this for real.

### Putting it together: weather for a trip

This program finds a place by name, then asks Open-Meteo for the three-day forecast at its coordinates. It uses `params`, `raise_for_status`, a `Client`, dataclasses and the error handling above:

```python
# file: trip_weather.py
from dataclasses import dataclass

import httpx

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


@dataclass
class Place:
    name: str
    country: str
    latitude: float
    longitude: float


@dataclass
class Day:
    date: str
    low: float
    high: float


def find_place(client: httpx.Client, name: str) -> Place:
    response = client.get(GEOCODING_URL, params={"name": name, "count": 1})
    response.raise_for_status()
    results = response.json().get("results", [])
    if not results:
        raise ValueError(f"unknown place: {name}")
    first = results[0]
    return Place(
        first["name"], first["country"], first["latitude"], first["longitude"]
    )


def get_forecast(client: httpx.Client, place: Place) -> list[Day]:
    response = client.get(
        FORECAST_URL,
        params={
            "latitude": place.latitude,
            "longitude": place.longitude,
            "daily": "temperature_2m_min,temperature_2m_max",
            "timezone": "auto",
            "forecast_days": 3,
        },
    )
    response.raise_for_status()
    daily = response.json()["daily"]
    return [
        Day(date, low, high)
        for date, low, high in zip(
            daily["time"],
            daily["temperature_2m_min"],
            daily["temperature_2m_max"],
        )
    ]


def main() -> None:
    try:
        with httpx.Client(timeout=10) as client:
            place = find_place(client, "Lisbon")
            days = get_forecast(client, place)
    except ValueError as error:
        print(error)
    except httpx.HTTPStatusError as error:
        print("the server answered with", error.response.status_code)
    except httpx.RequestError as error:
        print("could not reach the server:", type(error).__name__)
    else:
        print(f"Forecast for {place.name}, {place.country}")
        for day in days:
            print(f"{day.date}: {day.low} to {day.high} °C")


if __name__ == "__main__":
    main()
```

Output (the weather is an example; the dates and temperatures change every day):

```text
Forecast for Lisbon, Portugal
2026-12-09: 6.9 to 16.6 °C
2026-12-10: 6.6 to 14.8 °C
2026-12-11: 5.2 to 13.9 °C
```

`find_place` and `get_forecast` each do one job and take the client as an argument, which keeps them short and easy to test (lesson 2.15). The API leaves out `"results"` when it finds nothing, so `.get("results", [])` and the check turn that case into a clear `ValueError`. The `else` block of the `try` (lesson 1.19) runs only if nothing failed.

### requests and async httpx

**`requests`** is an older library that is still very common, and you will meet it in many tutorials and projects. Its basic use is almost the same: `requests.get(url, params=..., timeout=10)`, `response.json()`, `response.raise_for_status()`. Two differences matter: `requests` has **no timeout unless you set one**, and it has no async version. For new code, `httpx` is a good choice.

`httpx` also has an async client. With `asyncio` (lesson 2.17), the requests wait for the network at the same time:

```python
import asyncio

import httpx

URL = "https://geocoding-api.open-meteo.com/v1/search"


async def find_country(client: httpx.AsyncClient, city: str) -> str:
    response = await client.get(URL, params={"name": city, "count": 1})
    response.raise_for_status()
    return str(response.json()["results"][0]["country"])


async def main() -> None:
    async with httpx.AsyncClient(timeout=10) as client:
        countries = await asyncio.gather(
            find_country(client, "Lisbon"),
            find_country(client, "Rome"),
        )
    print(countries)  # ['Portugal', 'Italy']


asyncio.run(main())
```

`await client.get(...)` waits without blocking the event loop, so `gather` can send both requests together. `async with` is the async form of `with`. Lesson 4.02 explains it. Don't call the plain `httpx.get()` inside `async def`: it blocks, like `time.sleep()` in lesson 2.17.

## 🛠 Try it

These exercises call the real Open-Meteo services, so you need an internet connection. Use `timeout=10` in every call.

1. With `httpx.get()`, ask `https://geocoding-api.open-meteo.com/v1/search` for the place `"Porto"` (use `params={"name": "Porto", "count": 1}`). Print the status code and the `country` of the first result. Expected output: `200` and `Portugal`
2. Ask `https://api.open-meteo.com/v1/forecast` with `params={"latitude": 999, "longitude": 0, "daily": "temperature_2m_max"}`. Use `raise_for_status()` and catch `httpx.HTTPStatusError`. Print its status code. Expected output: `400`
3. Send a `POST` with `json={"city": "Faro"}` to `https://httpbin.org/post`, and print `response.json()["json"]`. Expected output: `{'city': 'Faro'}`
4. Use a `Client` to look up `"Lisbon"` and `"Rome"` in the geocoding service, and print the `country_code` of each, one per line. Expected output: `PT` and `IT`
5. Do exercise 4 asynchronously with `httpx.AsyncClient` and `asyncio.gather()`, but print a list of the `timezone` values. Expected output: `['Europe/Lisbon', 'Europe/Rome']`

:::solution
```python
import asyncio

import httpx

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

# 1.
response = httpx.get(
    GEOCODING_URL, params={"name": "Porto", "count": 1}, timeout=10
)
print(response.status_code)
print(response.json()["results"][0]["country"])

# 2.
try:
    response = httpx.get(
        FORECAST_URL,
        params={
            "latitude": 999,
            "longitude": 0,
            "daily": "temperature_2m_max",
        },
        timeout=10,
    )
    response.raise_for_status()
except httpx.HTTPStatusError as error:
    print(error.response.status_code)

# 3.
response = httpx.post(
    "https://httpbin.org/post", json={"city": "Faro"}, timeout=10
)
print(response.json()["json"])

# 4.
with httpx.Client(timeout=10) as client:
    for city in ["Lisbon", "Rome"]:
        response = client.get(GEOCODING_URL, params={"name": city, "count": 1})
        print(response.json()["results"][0]["country_code"])


# 5.
async def find_timezone(client: httpx.AsyncClient, city: str) -> str:
    response = await client.get(
        GEOCODING_URL, params={"name": city, "count": 1}
    )
    return str(response.json()["results"][0]["timezone"])


async def main() -> None:
    async with httpx.AsyncClient(timeout=10) as client:
        zones = await asyncio.gather(
            find_timezone(client, "Lisbon"),
            find_timezone(client, "Rome"),
        )
    print(list(zones))


asyncio.run(main())
```
:::

## 🧾 Recap

- A client sends a request (method, URL, headers, body) and the server sends a response (status code, headers, body). `GET` reads data, `POST` sends it.
- Status codes: 2xx success, 3xx redirect, 4xx your mistake, 5xx server failure.
- `httpx.get(url, params=..., timeout=...)` sends the request; `response.status_code` and `response.json()` read the answer.
- `raise_for_status()` raises `HTTPStatusError` for 4xx and 5xx; `RequestError` covers network failures and timeouts.
- `httpx.post(url, json=data)` sends JSON, and a `Client` reuses the connection for several requests.
- Convert the JSON into a dataclass near the request. `requests` is the older library, and `httpx.AsyncClient` works with `asyncio`.

## ⚠️ Common mistakes

**Reading the data without checking the status.**

```python
import httpx

response = httpx.get(
    "https://api.open-meteo.com/v1/forecast",
    params={
        "latitude": 999,
        "longitude": 0,
        "daily": "temperature_2m_max",
    },
)
data = response.json()
print(data["daily"])
```

You'll see an error like this:

```text
KeyError: 'daily'
```

The server answered with `400` and an error message, not the forecast. Call `response.raise_for_status()` before you use the data, and the real problem shows up first.

**Forgetting the parentheses of `json()`.**

```python
import httpx

response = httpx.get(
    "https://api.open-meteo.com/v1/forecast",
    params={
        "latitude": 38.7,
        "longitude": -9.1,
        "daily": "temperature_2m_max",
    },
)
print(response.json["daily"])
```

You'll see an error like this:

```text
TypeError: 'method' object is not subscriptable
```

`json` is a method. Write `response.json()["daily"]`.

**Catching only `HTTPStatusError`.** If the network is down, the request never gets a response, so `raise_for_status()` is never reached. The program stops with a traceback that ends with a line starting `httpx.ConnectError:`. Add `except httpx.RequestError` for network problems and timeouts.

## ❓ Quiz

```quiz
- question: "Which status code means the resource was not found?"
  options: ["200", "301", "404", "500"]
  answer: 2
  explanation: "`404` is in the 4xx group, the client's mistakes, and means the server has nothing at that URL."
- question: "A server answers `503` and your code calls `response.json()`. What does httpx do on its own?"
  options: ["Raises `HTTPStatusError` at once", "Returns the response without an error", "Retries until it gets `200`"]
  answer: 1
  explanation: "httpx raises for a bad status only when you call `raise_for_status()`. Until then you get a normal response."
- question: "Why use `params={\"name\": \"Lisbon\"}` instead of writing `?name=Lisbon` in the URL?"
  options: ["It makes the request a POST", "httpx builds and escapes the query string for you", "It is the only way to add a timeout", "It speeds up the server"]
  answer: 1
  explanation: "`params` handles the `?` and `&`, and escapes special characters, so you can't build a broken URL."
- question: "Which exception do you catch for a lost connection or a timeout?"
  options: ["`ValueError`", "`httpx.HTTPStatusError`", "`KeyError`", "`httpx.RequestError`"]
  answer: 3
  explanation: "No response arrives, so there is no status code. These failures raise `RequestError` or a subclass such as `TimeoutException`."
- question: "When is a `Client` better than calling `httpx.get()` each time?"
  options: ["For several requests to the same server", "When you want to use POST", "When the API returns XML"]
  answer: 0
  explanation: "A `Client` keeps the connection open and shares settings such as the timeout, so repeated requests are faster and shorter."
```
