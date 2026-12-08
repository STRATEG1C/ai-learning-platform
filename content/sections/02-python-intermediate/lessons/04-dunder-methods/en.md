---
title: Dunder methods
summary: Make your objects work with print, ==, sorted(), len(), in and + by defining special methods such as __str__, __repr__, __eq__, __lt__ and __add__.
---

## 🎯 Goal

Built-in types feel natural: you print a list, add two numbers, sort strings and ask for `len()`. Dunder methods let your own classes behave in the same way, so `print(trip)` shows something readable and `sorted(trips)` just works.

In this lesson you will learn:

- control what `print()` and the debugger show, with `__str__` and `__repr__`
- compare objects with `__eq__`, and sort them with `__lt__`
- make `len()`, `in` and `if obj:` work with `__len__`, `__contains__` and `__bool__`
- overload an operator such as `+` with `__add__`

## 📖 Explanation

### What are dunder methods?

**Dunder** is short for "double underscore". A dunder method has a name like `__init__`, with two underscores on each side. You don't call these methods yourself. Python calls them when you use certain syntax:

| You write | Python calls |
|---|---|
| `Trip("Lisbon", 4)` | `__init__` (after creating the object) |
| `print(trip)` | `__str__` |
| `trip == other` | `__eq__` |
| `len(journal)` | `__len__` |
| `a + b` | `__add__` |

Each dunder method is a **hook**: if your class defines it, Python uses it. If not, Python uses the default from `object` (lesson 2.02), or reports that the operation is not supported. The set of dunder methods is fixed, and each has a standard meaning, so you only need to learn the common ones.

### __str__ and __repr__

In lesson 2.01 you saw that `print(trip)` shows an address like `<__main__.Trip object at 0x10a3c2d50>`. Two dunder methods fix that. They both return a string, for different readers:

- `__str__` is for **users**: a friendly text. `print()` and f-strings use it.
- `__repr__` is for **programmers**: an exact text, ideally the code that would create the object. It is used in lists, in error messages, in the debugger and in the interactive prompt, and `repr(obj)` returns it.

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __repr__(self):
        return f"Trip({self.city!r}, {self.nights})"

    def __str__(self):
        return f"{self.city}, {self.nights} nights"


trip = Trip("Lisbon", 4)
print(trip)  # Lisbon, 4 nights
print(f"Next: {trip}")  # Next: Lisbon, 4 nights
print(repr(trip))  # Trip('Lisbon', 4)
print([trip])  # [Trip('Lisbon', 4)]
```

`print(trip)` and the f-string use `__str__`. `repr(trip)` uses `__repr__`, and so does the list: **a list always shows its items with `repr`**. In the f-string, `{self.city!r}` means "use `repr()` of this value", which is why the city has quotes in the output.

If you define only one, define `__repr__`. When a class has no `__str__`, Python falls back to `__repr__`, so one method fixes both `print(trip)` and the debugger output. The reverse doesn't work.

:::tip
A good `__repr__` looks like the code that creates the object: `Trip('Lisbon', 4)`. When you see this in an error message or a list, you know exactly what the object is.
:::

### __eq__: comparing objects

By default, `==` on your own objects compares identity: two objects are equal only if they are the same object.

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights


print(Trip("Lisbon", 4) == Trip("Lisbon", 4))  # False
```

For data like a trip, you probably want two trips with the same city and nights to be equal. Define `__eq__`:

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __eq__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.city == other.city and self.nights == other.nights


print(Trip("Lisbon", 4) == Trip("Lisbon", 4))  # True
print(Trip("Lisbon", 4) == Trip("Porto", 4))  # False
print(Trip("Lisbon", 4) == "Lisbon")  # False
```

`self` is the left side of `==`, and `other` is the right side. The `isinstance` check handles other types, such as the string in the last line. `NotImplemented` is a special value that means "I don't know how to compare with this type". Python then tries the other side, and finally answers `False`. The section on operators explains it more.

There is a side effect. **When you define `__eq__`, Python makes the class unhashable.** A hashable object can be a dictionary key or a set member (lessons 1.14 and 1.15):

```python
class Trip:
    def __init__(self, city):
        self.city = city

    def __eq__(self, other):
        return self.city == other.city


print({Trip("Lisbon")})
```

You'll see an error like this:

```text
TypeError: cannot use 'Trip' as a set element (unhashable type: 'Trip')
```

(Python 3.13 prints only `TypeError: unhashable type: 'Trip'`.) Python does this to protect you: equal objects must have equal hashes, and Python can't guess how you want to compute them. If you need hashing, add `__hash__`, built from the same values that `__eq__` compares. `hash()` gives the number that sets and dictionaries use to find items, and hashing a tuple (lesson 1.13) combines its values:

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __eq__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.city == other.city and self.nights == other.nights

    def __hash__(self):
        return hash((self.city, self.nights))


print(len({Trip("Lisbon", 4), Trip("Lisbon", 4)}))  # 1
```

With both methods, two equal trips are one item in a set. Only do this for objects that don't change after creation, because a changed object would be in the wrong place in a set.

### __lt__: sorting objects

`sorted()` and `list.sort()` compare items with `<`, which calls `__lt__` ("less than"). Without it, sorting your objects fails with `TypeError: '<' not supported between instances of 'Trip' and 'Trip'`. Define it with the rule that makes sense for you:

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __repr__(self):
        return f"Trip({self.city!r}, {self.nights})"

    def __lt__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.nights < other.nights


trips = [Trip("Lisbon", 4), Trip("Porto", 2), Trip("Faro", 3)]
print(sorted(trips))
print(min(trips))
```

Output:

```text
[Trip('Porto', 2), Trip('Faro', 3), Trip('Lisbon', 4)]
Trip('Porto', 2)
```

`sorted()` needs only `__lt__`. `min()` and `max()` use it too. The other comparisons (`>`, `<=`, `>=`) have their own dunder methods. Writing all of them is long, and lesson 2.12 shows a shortcut. If you need only one special order, you can also use `sorted(trips, key=...)` (lesson 1.18) and skip `__lt__`.

### __len__, __contains__ and __bool__

A class that holds a collection can act like one. `len(journal)` calls `__len__`, and `"Lisbon" in journal` calls `__contains__`:

```python
class Journal:
    def __init__(self):
        self.cities = []

    def add(self, city):
        self.cities.append(city)

    def __len__(self):
        return len(self.cities)

    def __contains__(self, city):
        return city in self.cities


journal = Journal()
print(len(journal))  # 0
print(bool(journal))  # False
journal.add("Lisbon")
print(len(journal))  # 1
print("Lisbon" in journal)  # True
print("Porto" in journal)  # False
```

`__len__` also controls **truthiness** (lesson 1.08). `if journal:` asks for the length: `0` means false and anything else means true, just like an empty list. If you want a different rule, define `__bool__`, which returns `True` or `False`, and Python will use it before `__len__`. For example, a `Money` object with an amount of `0` can count as false.

### Operator overloading with __add__

Operators call dunder methods too, and `__add__` is the one behind `+`. This is **operator overloading**: giving an operator a meaning for your own type. Here is a class for an amount of money in euros (whole euros keep the numbers simple):

```python
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __repr__(self):
        return f"Money({self.amount})"

    def __str__(self):
        return f"{self.amount} EUR"

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.amount + other.amount)


hotel = Money(85)
food = Money(20)
print(hotel + food)  # 105 EUR
print(sum([hotel, food], Money(0)))  # 105 EUR
```

`a + b` calls `a.__add__(b)`. The method returns a **new** `Money` and leaves both operands unchanged, like `1 + 2` does for numbers. `sum()` normally starts with the number `0`, which `Money` can't add, so you give the start value as the second argument.

What if the other side is not a `Money`? That is why the method returns `NotImplemented` (a value, not an error). Python then tries the other operand's methods, and when nobody knows what to do, it raises a clear `TypeError`:

```python
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.amount + other.amount)


print(Money(85) + 5)
```

You'll see an error like this:

```text
TypeError: unsupported operand type(s) for +: 'Money' and 'int'
```

Don't use `raise NotImplementedError` here: that is a different thing, and it would stop Python from trying the other side. Operators go in pairs and families (`__sub__` for `-`, `__mul__` for `*`), and each works in the same way. Don't overuse them: define an operator only when its meaning is obvious. `Money + Money` is. `trip + trip` is not.

### Putting it together

A `Trip` with a readable output, comparison and sorting, and a `Journal` that acts like a collection:

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __repr__(self):
        return f"Trip({self.city!r}, {self.nights})"

    def __str__(self):
        return f"{self.city} ({self.nights} nights)"

    def __eq__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return (self.city, self.nights) == (other.city, other.nights)

    def __hash__(self):
        return hash((self.city, self.nights))

    def __lt__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.nights < other.nights


class Journal:
    def __init__(self, trips):
        self.trips = list(trips)

    def __len__(self):
        return len(self.trips)

    def __contains__(self, trip):
        return trip in self.trips


journal = Journal([Trip("Lisbon", 4), Trip("Porto", 2), Trip("Faro", 3)])
print(len(journal))
print(Trip("Porto", 2) in journal)
print(sorted(journal.trips)[0])
print(set([Trip("Faro", 3), Trip("Faro", 3)]))
```

Output:

```text
3
True
Porto (2 nights)
{Trip('Faro', 3)}
```

`Trip("Porto", 2) in journal` is `True` although it is a different object, because `in` on the list uses `__eq__`. The set keeps one `Faro` trip, because the two are equal and have equal hashes. And the set prints with `repr`, as lists do.

## 🛠 Try it

1. Write a class `Trip` with `city` and `nights`. Add `__repr__` (shows `Trip('Lisbon', 4)`) and `__str__` (shows `Lisbon, 4 nights`). Print `trip` and then print the list `[trip]`. Expected output: `Lisbon, 4 nights` and `[Trip('Lisbon', 4)]`
2. Add `__eq__` (same city and nights) and `__hash__` to `Trip`. Print whether `Trip("Lisbon", 4) == Trip("Lisbon", 4)`, and then print the size of a set that holds both of these trips. Expected output: `True` and `1`
3. Add `__lt__` that compares `nights`. Sort `[Trip("Lisbon", 4), Trip("Porto", 2), Trip("Faro", 3)]` and print the list of cities in sorted order. Expected output: `['Porto', 'Faro', 'Lisbon']`
4. Write a class `Journal` with a list `cities`, an `add(city)` method, `__len__` and `__contains__`. Add `"Lisbon"` and `"Porto"`, then print `len(journal)` and `"Porto" in journal`. Expected output: `2` and `True`
5. Write a class `Money` with `amount`, a `__str__` that shows `8 EUR`, and `__add__` that returns a new `Money`. Print `Money(5) + Money(3)`. Expected output: `8 EUR`

:::solution
```python
# 1. - 3.
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    def __repr__(self):
        return f"Trip({self.city!r}, {self.nights})"

    def __str__(self):
        return f"{self.city}, {self.nights} nights"

    def __eq__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.city == other.city and self.nights == other.nights

    def __hash__(self):
        return hash((self.city, self.nights))

    def __lt__(self, other):
        if not isinstance(other, Trip):
            return NotImplemented
        return self.nights < other.nights


# 1.
trip = Trip("Lisbon", 4)
print(trip)
print([trip])

# 2.
print(Trip("Lisbon", 4) == Trip("Lisbon", 4))
print(len({Trip("Lisbon", 4), Trip("Lisbon", 4)}))

# 3.
trips = [Trip("Lisbon", 4), Trip("Porto", 2), Trip("Faro", 3)]
print([t.city for t in sorted(trips)])


# 4.
class Journal:
    def __init__(self):
        self.cities = []

    def add(self, city):
        self.cities.append(city)

    def __len__(self):
        return len(self.cities)

    def __contains__(self, city):
        return city in self.cities


journal = Journal()
journal.add("Lisbon")
journal.add("Porto")
print(len(journal))
print("Porto" in journal)


# 5.
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __str__(self):
        return f"{self.amount} EUR"

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.amount + other.amount)


print(Money(5) + Money(3))
```
:::

## 🧾 Recap

- Dunder methods (`__name__`) are hooks that Python calls for you when you use syntax such as `print()`, `==`, `len()` or `+`.
- `__str__` gives a friendly text for `print()` and f-strings. `__repr__` gives an exact text for lists and debugging. Define `__repr__` first, since it is the fallback.
- `__eq__` compares by value. Defining it removes `__hash__`, so add `__hash__` if you need the objects in sets or as keys.
- `__lt__` makes `sorted()`, `min()` and `max()` work.
- `__len__` and `__contains__` give `len()` and `in`. `__bool__` (or `__len__`) decides truthiness.
- `__add__` overloads `+`. Return `NotImplemented` for types you don't support, and use operators only when the meaning is obvious.

## ⚠️ Common mistakes

**Printing a string instead of returning it.**

```python
class Trip:
    def __init__(self, city):
        self.city = city

    def __str__(self):
        print(self.city)


print(Trip("Lisbon"))
```

You'll see an error like this:

```text
TypeError: __str__ returned non-string (type NoneType)
```

`__str__` must `return` a string, and `print()` shows it. Write `return self.city`.

**Defining `__eq__` and then using the object in a set or as a dictionary key.** The `unhashable type` error (shown above) means that you need `__hash__` as well, or that the object should not be a key.

**Comparing with a different type and getting an `AttributeError`.**

```python
class Trip:
    def __init__(self, city):
        self.city = city

    def __eq__(self, other):
        return self.city == other.city


print(Trip("Lisbon") == "Lisbon")
```

You'll see an error like this:

```text
AttributeError: 'str' object has no attribute 'city'
```

The method assumed that `other` is a `Trip`. Check `isinstance(other, Trip)` first and return `NotImplemented`.

**Changing `self` inside `__add__`.** An operator like `+` should return a new object and leave the operands as they are. If `a + b` changed `a`, then `total = a + b` would surprise everybody.

## ❓ Quiz

```quiz
- question: "A class defines `__repr__` but not `__str__`. What does `print(trip)` show?"
  options: ["The default `<__main__.Trip object at ...>`", "An `AttributeError`", "Nothing", "The text from `__repr__`"]
  answer: 3
  explanation: "When `__str__` is missing, Python falls back to `__repr__`, so one method improves both."
- question: "What does `print([trip])` use to show each item in the list?"
  options: ["`__str__` of the item", "`__repr__` of the item", "`__len__` of the list", "`__eq__` of the item"]
  answer: 1
  explanation: "Containers always show their items with `repr`, so a good `__repr__` helps in lists, errors and the debugger."
- question: "You add `__eq__` to a class and then put its objects into a set. What happens, if you don't define `__hash__`?"
  options: ["Duplicates are removed automatically", "The set is always empty", "`TypeError: unhashable type`", "The objects are compared by identity again"]
  answer: 2
  explanation: "Defining `__eq__` without `__hash__` makes the class unhashable, so it can't go in a set or be a dictionary key."
- question: "Which dunder method must a class have for `sorted(trips)` to work?"
  options: ["`__sort__`", "`__eq__`", "`__len__`", "`__lt__`"]
  answer: 3
  explanation: "`sorted()` compares items with `<`, which calls `__lt__`."
- question: "Why does `__add__` return `NotImplemented` when `other` is not a `Money`?"
  options: ["So that Python can try other options and then raise a clear `TypeError`", "So that the program stops with `NotImplementedError`", "So that `Money + 5` returns `5`", "So that `Money` is converted to a number"]
  answer: 0
  explanation: "`NotImplemented` tells Python that this method can't handle the other type. If nothing else can, Python reports an unsupported operand."
```
