
from app.services.employee_processor import process_employees

rows = [
    {
        "Emp_ID": "E001",
        "First_Name": "Asha",
        "Last_Name": "Shah",
        "Email": "asha@example.com",
        "Dept": "IT",
        "DOJ": "2025-01-10",
        "Basic": "25000",
        "HRA": "10000",
        "Allowance": "5000"
    },
    {
        "Emp_ID": "E002",
        "First_Name": "Ravi",
        "Last_Name": "Das",
        "Email": "ravi@example.com",
        "Dept": "",
        "DOJ": "2025-02-15",
        "Basic": "22000",
        "HRA": "",
        "Allowance": "4000"
    },
    {
        "Emp_ID": "E003",
        "First_Name": "Mira",
        "Last_Name": "Rao",
        "Email": "bad-email",
        "Dept": "HR",
        "DOJ": "invalid-date",
        "Basic": "30000",
        "HRA": "8000",
        "Allowance": "1000"
    },
    {
        "Emp_ID": "E001",
        "First_Name": "Dev",
        "Last_Name": "Sen",
        "Email": "dev@example.com",
        "Dept": "IT",
        "DOJ": "2025-03-01",
        "Basic": "20000",
        "HRA": "5000",
        "Allowance": "2000"
    },
    {
        "Emp_ID": "E004",
        "First_Name": "Neel",
        "Last_Name": "Jain",
        "Email": "neel@example.com",
        "Dept": "IT",
        "DOJ": "2025-03-01",
        "Basic": "-500",
        "HRA": "0",
        "Allowance": "0"
    }
]

mapping = {
    "employee_code": "Emp_ID",
    "employee_name": {
        "type": "join",
        "columns": ["First_Name", "Last_Name"],
        "separator": " "
    },
    "email": "Email",
    "department": "Dept",
    "joining_date": "DOJ",
    "basic_salary": "Basic",
    "hra": "HRA",
    "allowances": "Allowance"
}

result = process_employees(rows, mapping)

print(result)
