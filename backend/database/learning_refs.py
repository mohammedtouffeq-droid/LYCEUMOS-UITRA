"""Keep numeric IDs compatible and store curriculum slugs without coercion."""


def split_reference(value):
    if value is None:
        return None, None
    ref = str(value)
    if len(ref) <= 11 and ref.removeprefix("-").isascii() and ref.removeprefix("-").isdecimal():
        number = int(ref)
        if -(2**31) <= number < 2**31 and str(number) == ref:
            return number, None
    return None, ref


def public_record(row, field):
    record = dict(row)
    reference = record.pop(field + "_ref", None)
    if reference is not None:
        record[field + "_id"] = reference
    return record
