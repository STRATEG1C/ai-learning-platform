---
title: Dictionaries
summary: Store values under names (keys) in a dictionary, read and change them, loop over them, count with them and nest them.
---

## 🎯 Goal

A list finds things by position, but real data usually has names: a trip has a city, a number of nights and a price. A dictionary stores values under names, so you can ask for `trip["city"]` instead of remembering that the city is item number 0.

In this lesson you will learn:

- create a dictionary and read values by key
- add, change and remove entries, and handle a missing key with `.get()`
- check for a key and loop over keys, values and pairs
- count things with a dictionary
- build nested data, such as a list of trips

## 📖 Explanation

### Creating a dictionary

A **dictionary** (`dict`) is a collection of **key–value pairs**. Each key is a name, and it points to a value. A dictionary is written in curly brackets, with `key: value` pairs separated by commas:

```python
trip = {"city": "Lisbon", "nights": 4, "distance": 320}
print(trip)  # {'city': 'Lisbon', 'nights': 4, 'distance': 320}
print(type(trip))  # <class 'dict'>
print(len(trip))  # 3
```

`len()` gives the number of pairs. An empty dictionary is `{}`.

The keys of one dictionary are **unique**: each key appears once. The values can be anything, and the same value can appear many times. Since Python 3.7, a dictionary also **keeps the order** in which you added the pairs.

### Reading a value

Use the key in square brackets:

```python
trip = {"city": "Lisbon", "nights": 4, "distance": 320}
print(trip["city"])  # Lisbon
print(trip["nights"] * 85)  # 340
```

If the key does not exist, Python raises a `KeyError`:

```python
trip = {"city": "Lisbon", "nights": 4}
print(trip["price"])
```

You'll see an error like this:

```text
KeyError: 'price'
```

### Reading safely with get()

When a key may be missing, use `.get()`. It returns `None` instead of an error:

```python
trip = {"city": "Lisbon", "nights": 4}
print(trip.get("price"))  # None
```

You can give a second argument, the **default value**, to get something else when the key is missing:

```python
trip = {"city": "Lisbon", "nights": 4}
print(trip.get("price", 0))  # 0
print(trip.get("nights", 0))  # 4
```

Use `[]` when the key must be there, because then an error shows you the bug. Use `.get()` when a missing key is normal.

### Adding, changing and removing

Assigning to a key does two jobs. If the key is new, it adds a pair. If the key exists, it replaces the value:

```python
trip = {"city": "Lisbon", "nights": 4}
trip["price"] = 85.5  # new key: added
trip["nights"] = 5  # existing key: changed
print(trip)  # {'city': 'Lisbon', 'nights': 5, 'price': 85.5}
```

To remove a pair, use `del`, or `.pop()` when you also want the removed value:

```python
trip = {"city": "Lisbon", "nights": 5, "price": 85.5}
del trip["price"]
nights = trip.pop("nights")
print(nights)  # 5
print(trip)  # {'city': 'Lisbon'}
```

Both raise a `KeyError` when the key is missing. With `.pop()` you can avoid that by giving a default: `trip.pop("price", None)`.

`.update()` copies many pairs into a dictionary at once, from another dictionary:

```python
trip = {"city": "Lisbon", "nights": 4}
trip.update({"nights": 5, "price": 85.5})
print(trip)  # {'city': 'Lisbon', 'nights': 5, 'price': 85.5}
```

Existing keys get the new value, and new keys are added.

### Checking for a key

The `in` operator checks the **keys**, not the values:

```python
trip = {"city": "Lisbon", "nights": 4}
print("city" in trip)  # True
print("Lisbon" in trip)  # False
print("price" not in trip)  # True
```

`"Lisbon"` is a value, so `in` says `False`. To check the values, use `"Lisbon" in trip.values()`, which you will see in a moment.

### Which values can be keys

A key must be a value that cannot change: a string, a number, a boolean or a tuple (lesson 1.13). Strings are the most common. A list can't be a key, because a list can change:

```python
distances = {("Lisbon", "Porto"): 313, ("Porto", "Faro"): 560}
print(distances[("Lisbon", "Porto")])  # 313

bad = {["Lisbon", "Porto"]: 313}
```

You'll see an error like this:

```text
TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

"Unhashable" means that Python can't use the value as a key. Older Python versions show only `unhashable type: 'list'`. Use a tuple instead.

### Looping over a dictionary

A `for` loop over a dictionary gives its **keys**. Three methods give you more control:

- `.keys()`: the keys
- `.values()`: the values
- `.items()`: the pairs, as tuples of `(key, value)`

```python
trip = {"city": "Lisbon", "nights": 4, "distance": 320}

for key in trip:
    print(key)

for value in trip.values():
    print(value)

for key, value in trip.items():
    print(f"{key} = {value}")
```

Output:

```text
city
nights
distance
Lisbon
4
320
city = Lisbon
nights = 4
distance = 320
```

`.items()` is the one you will use most. Each round gives a tuple, and the unpacking from lesson 1.13 puts the key and the value into two names.

:::warning
Don't add or remove keys while you loop over the same dictionary. Python raises a `RuntimeError`. Change the values or build a new dictionary instead.
:::

### Counting with a dictionary

A dictionary is a good tool for counting how often something appears. The key is the thing you count, and the value is the count:

```python
visits = ["Lisbon", "Porto", "Lisbon", "Faro", "Porto", "Lisbon"]
counts = {}

for city in visits:
    counts[city] = counts.get(city, 0) + 1

print(counts)  # {'Lisbon': 3, 'Porto': 2, 'Faro': 1}
```

The key line is `counts[city] = counts.get(city, 0) + 1`. If the city is already in the dictionary, `.get()` gives its count, and 1 is added. If it is new, `.get()` gives the default 0, so the new count is 1. Without `.get()` you would get a `KeyError` for every new city.

### Nested data

The values of a dictionary can be lists or other dictionaries. A **dict of dicts** stores records under a key:

```python
trips = {
    "lisbon": {"nights": 4, "price": 85.5},
    "porto": {"nights": 2, "price": 70.0},
}
print(trips["porto"]["nights"])  # 2
trips["lisbon"]["nights"] = 5
```

`trips["porto"]` gives the inner dictionary, and the second pair of brackets reads from it.

A **list of dicts** is even more common: one dictionary per record, in a list that you can loop over, sort and extend:

```python
journal = [
    {"city": "Lisbon", "nights": 4},
    {"city": "Porto", "nights": 2},
]
journal.append({"city": "Faro", "nights": 3})

for trip in journal:
    print(f"{trip['city']}: {trip['nights']} nights")
```

Output:

```text
Lisbon: 4 nights
Porto: 2 nights
Faro: 3 nights
```

Inside an f-string with double quotes, use single quotes for the key: `trip['city']`.

This shape, dictionaries with lists and other dictionaries inside, is also what JSON looks like. JSON is the format that web apps use to send data, and you will meet it later in this section.

### Putting it together

The journal of trips, with a total number of nights for each country. The loop reads every trip, and `.get()` starts a new country at 0:

```python
journal = [
    {"city": "Lisbon", "country": "Portugal", "nights": 4},
    {"city": "Seville", "country": "Spain", "nights": 3},
    {"city": "Porto", "country": "Portugal", "nights": 2},
    {"city": "Madrid", "country": "Spain", "nights": 2},
    {"city": "Faro", "country": "Portugal", "nights": 3},
]

nights_per_country = {}
for trip in journal:
    country = trip["country"]
    nights_per_country[country] = (
        nights_per_country.get(country, 0) + trip["nights"]
    )

for country, nights in nights_per_country.items():
    print(f"{country}: {nights} nights")
```

Output:

```text
Portugal: 9 nights
Spain: 5 nights
```

It is the counting pattern again, but it adds `trip["nights"]` instead of 1.

## 🛠 Try it

1. Create `trip = {"city": "Porto", "nights": 2}`. Add the key `"price"` with the value `70.0`, change `"nights"` to `3`, and print the dictionary. Expected output: `{'city': 'Porto', 'nights': 3, 'price': 70.0}`
2. With the same `trip`, print the value of `"country"` with `.get()` and the default `"unknown"`, and then print whether `"city"` is a key. Expected output: `unknown` and `True`
3. Loop over `trip.items()` and print each pair in the form `city: Porto`. Expected output: `city: Porto`, `nights: 3` and `price: 70.0`
4. Count the letters of `"lisbon"` in a dictionary and print it. Expected output: `{'l': 1, 'i': 1, 's': 1, 'b': 1, 'o': 1, 'n': 1}`. Then count the words of `"porto faro porto"` (use `.split()`) and print that dictionary. Expected output: `{'porto': 2, 'faro': 1}`
5. Create `journal = [{"city": "Lisbon", "distance": 320}, {"city": "Porto", "distance": 45}]`. Add a third trip for Faro with the distance 280, then print the sum of all distances. Expected output: `645`

:::solution
```python
# 1.
trip = {"city": "Porto", "nights": 2}
trip["price"] = 70.0
trip["nights"] = 3
print(trip)

# 2.
print(trip.get("country", "unknown"))
print("city" in trip)

# 3.
for key, value in trip.items():
    print(f"{key}: {value}")

# 4.
letters = {}
for letter in "lisbon":
    letters[letter] = letters.get(letter, 0) + 1
print(letters)

words = {}
for word in "porto faro porto".split():
    words[word] = words.get(word, 0) + 1
print(words)

# 5.
journal = [
    {"city": "Lisbon", "distance": 320},
    {"city": "Porto", "distance": 45},
]
journal.append({"city": "Faro", "distance": 280})
total = 0
for entry in journal:
    total += entry["distance"]
print(total)
```
:::

## 🧾 Recap

- A dictionary stores `key: value` pairs in curly brackets. Keys are unique, and the order of insertion is kept. `len()` counts the pairs.
- `d[key]` reads a value and raises a `KeyError` for a missing key. `d.get(key)` gives `None`, and `d.get(key, default)` gives your default.
- `d[key] = value` adds or changes a pair. `del d[key]` and `d.pop(key)` remove it, and `d.update(other)` copies many pairs.
- `in` checks the keys. Keys must be unchanging values such as strings, numbers and tuples, and never lists.
- Loop with `.keys()`, `.values()` or `.items()`, which gives `(key, value)` pairs to unpack.
- Count with `counts[x] = counts.get(x, 0) + 1`, and nest dictionaries and lists to store records, for example a list of trip dictionaries.

## ⚠️ Common mistakes

**Reading a key that doesn't exist.**

```python
trip = {"city": "Lisbon"}
print(trip["nights"])
```

You'll see an error like this:

```text
KeyError: 'nights'
```

Check with `"nights" in trip` first, or use `trip.get("nights", 0)`.

**Mixing up keys and values with `in`.**

```python
trip = {"city": "Lisbon"}
print("Lisbon" in trip)  # False
```

`in` looks at the keys. Use `"Lisbon" in trip.values()` to look at the values.

**Using a list as a key.**

```python
visited = {["Lisbon", "Porto"]: 2}
```

You'll see an error like this:

```text
TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

Keys can't change, and a list can. Use a tuple: `{("Lisbon", "Porto"): 2}`.

**Forgetting that a new key needs a start value when counting.**

```python
counts = {}
for city in ["Lisbon", "Porto"]:
    counts[city] += 1
```

You'll see an error like this:

```text
KeyError: 'Lisbon'
```

`counts[city] += 1` reads the old value first, and there is none. Use `counts[city] = counts.get(city, 0) + 1`.

**Expecting a dictionary to have a position.**

```python
trip = {"city": "Lisbon", "nights": 4}
print(trip[0])
```

You'll see an error like this:

```text
KeyError: 0
```

A dictionary is searched by key, not by position. `trip[0]` looks for the key `0`.

## ❓ Quiz

```quiz
- question: "What does `print({\"a\": 1, \"b\": 2}.get(\"c\", 0))` print?"
  options: ["`0`", "`None`", "A `KeyError` is raised", "`2`"]
  answer: 0
  explanation: "The key `c` is missing, so `.get()` returns the default value that you gave, `0`."
- question: "What does `print(\"Lisbon\" in {\"city\": \"Lisbon\"})` print?"
  options: ["`True`, because the value `Lisbon` is in the dictionary", "`False`, because `in` checks only the keys", "A `KeyError` is raised"]
  answer: 1
  explanation: "For a dictionary, `in` checks the keys. `Lisbon` is a value, and the only key is `city`."
- question: "Which of these can be a dictionary key?"
  options: ["`[1, 2]`", "`{\"a\": 1}`", "`(1, 2)`", "`[\"a\"]`"]
  answer: 2
  explanation: "A key must be a value that can't change. A tuple is fine, and lists and dictionaries are not."
- question: "What does `counts[word] = counts.get(word, 0) + 1` do when `word` is a new word?"
  options: ["It raises a `KeyError`", "It sets the count of the word to `1`", "It sets the count of the word to `0`", "It does nothing"]
  answer: 1
  explanation: "`.get(word, 0)` gives the default `0` for a new word, and then `1` is added, so the new count is `1`."
- question: "With `trip = {\"city\": \"Porto\", \"nights\": 2}`, what does `for k, v in trip.items(): print(k)` print?"
  options: ["`Porto` and `2`", "`city` and `nights`", "`('city', 'Porto')` and `('nights', 2)`"]
  answer: 1
  explanation: "`.items()` gives `(key, value)` pairs. The loop unpacks each pair into `k` and `v`, and the code prints only `k`, the key."
```
