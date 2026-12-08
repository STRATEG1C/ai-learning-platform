---
title: Dicts & sets
summary: Store data by name with dictionaries, and keep unique values with sets.
---

## 🎯 Goal

Lists find things by position. Often you want to find them by **name** instead: "the email of this user", "the price of this product". Dictionaries do that. Sets help when you only care about which values exist, and each value counts once.

After this lesson you will be able to:

- create dictionaries, read, add, update and delete entries;
- loop over keys, values and items;
- model a record with a nested dictionary;
- use sets for unique values and set operations.

## 📖 Explanation

### Dictionaries

A **dictionary** (dict) stores **key-value pairs** in curly braces. You look up a value by its key:

```python
place = {"name": "Porto", "country": "Portugal", "visited": True}
print(place["name"])     # Porto
print(place["visited"])  # True
print(len(place))        # 3
```

Keys are usually strings, but they can also be numbers or tuples. Each key appears only once. Values can be anything.

Asking for a key that doesn't exist raises a `KeyError`:

```python
place = {"name": "Porto"}
print(place["rating"])
```

You'll see an error like this:

```text
KeyError: 'rating'
```

### Safe access with get

The `get()` method returns `None` when a key is missing, or a default value that you choose:

```python
place = {"name": "Porto"}
print(place.get("rating"))       # None
print(place.get("rating", 0))    # 0
print(place.get("name", "?"))    # Porto
```

To check whether a key exists, use `in`. It looks at the **keys**:

```python
place = {"name": "Porto"}
print("name" in place)    # True
print("rating" in place)  # False
```

### Adding, updating and deleting

Dictionaries are mutable. Assigning to a key adds it, or replaces the value if the key already exists:

```python
place = {"name": "Porto"}
place["country"] = "Portugal"   # add
place["name"] = "Porto, PT"     # update
print(place)  # {'name': 'Porto, PT', 'country': 'Portugal'}

del place["country"]            # delete
print(place)  # {'name': 'Porto, PT'}

removed = place.pop("name")     # delete and return the value
print(removed)  # Porto, PT
print(place)    # {}
```

### Keys, values and items

Three methods give you the parts of a dictionary, and you can loop over them with `for` (you will study loops in lesson 1.14, here is a first look):

```python
ratings = {"Lisbon": 5, "Porto": 4, "Faro": 3}

print(list(ratings.keys()))    # ['Lisbon', 'Porto', 'Faro']
print(list(ratings.values()))  # [5, 4, 3]
print(list(ratings.items()))   # [('Lisbon', 5), ('Porto', 4), ('Faro', 3)]
```

`items()` gives (key, value) pairs, which you can unpack:

```python
ratings = {"Lisbon": 5, "Porto": 4}
for city, stars in ratings.items():
    print(f"{city}: {stars}")
```

Output:

```text
Lisbon: 5
Porto: 4
```

A dictionary remembers the order in which keys were added.

### Nested dictionaries

Values can be dictionaries or lists too. This is how you describe a real record, such as a user:

```python
user = {
    "name": "Ada",
    "email": "ada@example.com",
    "address": {"city": "Lisbon", "zip": "1000-001"},
    "trips": ["Porto", "Faro"],
}
print(user["address"]["city"])  # Lisbon
print(user["trips"][0])         # Porto
user["address"]["city"] = "Porto"
print(user["address"])          # {'city': 'Porto', 'zip': '1000-001'}
```

Read `user["address"]["city"]` from left to right: first the address dictionary, then its `"city"` key. This shape (dictionaries and lists inside each other) is exactly what JSON looks like, which you will meet in lesson 2.02.

### Sets

A **set** is an unordered collection of **unique** values. It is written with curly braces, but without key-value pairs:

```python
visited = {"Lisbon", "Porto", "Lisbon"}
print(len(visited))  # 2
```

The duplicate `"Lisbon"` is dropped. Sets are mutable, and they are very fast for checking whether a value is present:

```python
visited = {"Lisbon", "Porto"}
visited.add("Faro")
visited.add("Porto")          # already there: nothing changes
print(len(visited))           # 3
print("Faro" in visited)      # True
visited.discard("Lisbon")     # remove if present, no error
print("Lisbon" in visited)    # False
```

An empty set is created with `set()`. The braces `{}` alone make an empty **dictionary**.

To remove duplicates from a list, convert it to a set and back:

```python
tags = ["food", "beach", "food", "wine", "beach"]
unique = sorted(set(tags))
print(unique)  # ['beach', 'food', 'wine']
```

(Sets have no fixed order, so we sorted the result to get a stable output.)

### Set operations

Sets support math-style operations. Imagine two friends and the cities they visited:

```python
ada = {"Lisbon", "Porto", "Faro"}
bob = {"Porto", "Faro", "Sintra"}

print(sorted(ada | bob))   # ['Faro', 'Lisbon', 'Porto', 'Sintra']
print(sorted(ada & bob))   # ['Faro', 'Porto']
print(sorted(ada - bob))   # ['Lisbon']
```

- `|` is the **union**: everything from both sets.
- `&` is the **intersection**: only what is in both.
- `-` is the **difference**: what is in the first set but not in the second.

### Which one to use?

| You need... | Use |
|---|---|
| an ordered sequence you can change, with repeats | list |
| a fixed group of values | tuple |
| to look values up by a name (key) | dict |
| unique values and fast "is it in there?" checks | set |

:::tip
If you find yourself writing `if x in some_list` on a big list many times, a set will be much faster.
:::

## 🛠 Try it

1. Create a dict `trip = {"city": "Faro", "days": 3}`. Add the key `"budget"` with the value `450` and print the dict. Expected output: `{'city': 'Faro', 'days': 3, 'budget': 450}`.
2. Print the `"rating"` of that dict, or the text `no rating` if it is missing. Expected output: `no rating`.
3. Loop over `{"Lisbon": 5, "Porto": 4}` with `.items()` and print lines like `Lisbon -> 5`.
4. Remove the duplicates from `["a", "b", "a", "c", "b"]` and print how many unique values there are. Expected output: `3`.
5. Print the cities that are in `{"Lisbon", "Porto"}` but not in `{"Porto", "Faro"}`. Expected output: `{'Lisbon'}`.

:::solution
```python
# 1.
trip = {"city": "Faro", "days": 3}
trip["budget"] = 450
print(trip)  # {'city': 'Faro', 'days': 3, 'budget': 450}

# 2.
print(trip.get("rating", "no rating"))  # no rating

# 3.
ratings = {"Lisbon": 5, "Porto": 4}
for city, stars in ratings.items():
    print(f"{city} -> {stars}")

# 4.
letters = ["a", "b", "a", "c", "b"]
print(len(set(letters)))  # 3

# 5.
print({"Lisbon", "Porto"} - {"Porto", "Faro"})  # {'Lisbon'}
```
:::

## ⚠️ Common mistakes

- **Reading a missing key with `[]`.** `user["phone"]` raises `KeyError: 'phone'` if there is no phone. Use `user.get("phone")`, or check with `"phone" in user`.
- **Expecting `{}` to be an empty set.** `{}` is an empty dictionary. Use `set()` for an empty set.
- **Using a list as a key.** `{[1, 2]: "x"}` raises `TypeError: unhashable type: 'list'`. Keys must be immutable, so use a tuple: `{(1, 2): "x"}`.
- **Expecting a set to keep order or allow indexing.** `visited[0]` raises `TypeError: 'set' object is not subscriptable`. If you need order or positions, use a list.
- **Using `in` to search values.** `"Porto" in ratings` checks the **keys**. To search values, use `"Porto" in ratings.values()`.

## ❓ Quiz

```quiz
- question: "What does `{\"a\": 1}.get(\"b\", 0)` return?"
  options: ["`None`", "A `KeyError`", "`0`"]
  answer: 2
  explanation: "`get()` returns the default value (here `0`) when the key is missing, and doesn't raise an error."
- question: "What is `len({1, 2, 2, 3, 3, 3})`?"
  options: ["3", "6", "2"]
  answer: 0
  explanation: "A set keeps each value only once, so it holds `{1, 2, 3}`."
- question: "`user = {\"address\": {\"city\": \"Lisbon\"}}`. Which expression gives `\"Lisbon\"`?"
  options: ["`user[\"city\"]`", "`user[\"address\"][\"city\"]`", "`user.address.city`"]
  answer: 1
  explanation: "First look up the `\"address\"` key, which returns the inner dict, then look up `\"city\"` in it."
- question: "What does `{\"a\", \"b\"} & {\"b\", \"c\"}` return?"
  options: ["`{'a', 'b', 'c'}`", "`{'a'}`", "`{'b'}`"]
  answer: 2
  explanation: "`&` is the intersection: only the values that are in both sets."
- question: Which collection is the best choice to look up a product's price by its name?
  options: ["A dict from name to price", "A set of names", "A list of prices"]
  answer: 0
  explanation: "A dict is built for finding a value by its key."
```

## 🧾 Recap

- A **dict** stores key-value pairs: `d["key"]`, `d.get("key", default)`, `d["key"] = value`, `del d["key"]`.
- `in` checks keys. `.keys()`, `.values()` and `.items()` give the parts of a dict.
- Values can be lists or dicts, so you can model records with **nested** structures.
- A **set** holds unique values. `add`, `discard` and `in` work on it. `|`, `&` and `-` are union, intersection and difference.
- `{}` is an empty dict, `set()` is an empty set.
- Choose a **dict** to look up by name, a **set** for uniqueness, a **list** for order.
