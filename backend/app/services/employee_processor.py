
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation


def get_value(row, column):
    """Read a CSV value using the selected source column."""
    if not column:
        return ""

    value = row.get(column, "")
    return str(value).strip() if value is not None else ""


def format_decimal(value):
    """Convert Decimal to a clean string without unnecessary zeros."""
    return format(value.normalize(), "f")


def parse_date(value):
    """Convert supported date formats into ISO format."""
    if not value:
        raise ValueError("Joining date is required")

    supported_formats = [
        "%Y-%m-%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%Y/%m/%d",
    ]

    for date_format in supported_formats:
        try:
            parsed_date = datetime.strptime(value, date_format)
            return parsed_date.strftime("%Y-%m-%d")
        except ValueError:
            continue

    raise ValueError("Invalid joining date")


def parse_salary(value, field_name, required=False):
    """Validate salary values without silently converting invalid input to zero."""
    if not value:
        if required:
            raise ValueError(f"{field_name} is required")
        return Decimal("0")

    try:
        amount = Decimal(value)
    except InvalidOperation:
        raise ValueError(f"{field_name} must be a valid number")

    if not amount.is_finite():
        raise ValueError(f"{field_name} must be a valid number")

    if amount < 0:
        raise ValueError(f"{field_name} cannot be negative")

    return amount


def valid_email(email):
    """Basic email format validation."""
    pattern = r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"
    return bool(re.match(pattern, email))


def process_employees(rows, mapping):
    """
    Transform and validate uploaded employee rows.

    Returns:
        valid_records: List of valid employee records.
        invalid_records: List of invalid records with errors.
    """

    valid_records = []
    invalid_records = []

    seen_employee_codes = set()

    for index, row in enumerate(rows):
        row_number = index + 2
        errors = []

        # 1. Employee Code
        employee_code = get_value(row, mapping.get("employee_code"))

        if not employee_code:
            errors.append("Employee Code is required")
        elif employee_code in seen_employee_codes:
            errors.append("Duplicate Employee Code")
        else:
            seen_employee_codes.add(employee_code)

        # 2. Employee Name
        name_config = mapping.get("employee_name", {})
        if isinstance(name_config, dict) and name_config.get("type") == "join":
            name_columns = name_config.get("columns", [])
            first_name = get_value(
                row, name_columns[0] if len(name_columns) > 0 else None
            )
            last_name = get_value(
                row, name_columns[1] if len(name_columns) > 1 else None
            )
            separator = name_config.get("separator", " ")
            employee_name = separator.join(
                part for part in [first_name, last_name] if part
            ).strip()
        else:
            employee_name = get_value(row, mapping.get("employee_name"))

        if not employee_name:
            errors.append("Employee Name is required")

        # 3. Email
        email = get_value(row, mapping.get("email"))

        if email and not valid_email(email):
            errors.append("Invalid email address")

        # 4. Department
        department = get_value(row, mapping.get("department"))
        if not department:
            department = "General"

        # 5. Joining Date
        joining_date = ""
        try:
            joining_date = parse_date(
                get_value(row, mapping.get("joining_date"))
            )
        except ValueError as error:
            errors.append(str(error))

        # 6. Basic Salary
        basic_salary = Decimal("0")
        try:
            basic_salary = parse_salary(
                get_value(row, mapping.get("basic_salary")),
                "Basic Salary",
                required=True
            )
        except ValueError as error:
            errors.append(str(error))

        # 7. HRA - blank values become zero
        hra = Decimal("0")
        try:
            hra = parse_salary(
                get_value(row, mapping.get("hra")),
                "HRA"
            )
        except ValueError as error:
            errors.append(str(error))

        # 8. Other Allowances - blank values become zero
        allowances = Decimal("0")
        try:
            allowances = parse_salary(
                get_value(row, mapping.get("allowances")),
                "Other Allowances"
            )
        except ValueError as error:
            errors.append(str(error))

        # 9. Calculate Gross Salary
        gross_salary = basic_salary + hra + allowances

        employee = {
            "employee_code": employee_code,
            "employee_name": employee_name,
            "email": email,
            "department": department,
            "joining_date": joining_date,
            "basic_salary": format_decimal(basic_salary),
            "hra": format_decimal(hra),
            "other_allowances": format_decimal(allowances),
            "gross_salary": format_decimal(gross_salary),
        }

        if errors:
            invalid_records.append({
                "row_number": row_number,
                "data": employee,
                "errors": errors
            })
        else:
            valid_records.append(employee)

    return {
        "total_records": len(rows),
        "valid_count": len(valid_records),
        "invalid_count": len(invalid_records),
        "valid_records": valid_records,
        "invalid_records": invalid_records
    }
