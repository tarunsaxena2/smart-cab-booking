# ER Diagram

```mermaid
erDiagram
  users ||--o| drivers : is
  users ||--o{ bookings : books
  drivers |o--o{ bookings : takes
  drivers ||--o{ vehicles : owns
  bookings ||--o| payments : paid_by
  bookings ||--o| reviews : has
  users ||--o{ reviews : writes
  drivers ||--o{ reviews : receives
  users ||--o{ notifications : gets
  users {
    int id
    string name
    string email
    string phone
    string password
    string role
  }
  drivers {
    int id
    int user_id
    string license_number
    string experience
    string rating
    string availability
  }
  vehicles {
    int id
    int driver_id
    string vehicle_type
    string vehicle_number
  }
  bookings {
    int id
    int user_id
    int driver_id
    string pickup_location
    string drop_location
    string cab_type
    string distance_km
    string estimated_fare
    string booking_status
    string start_otp
  }
  payments {
    int id
    int booking_id
    string amount
    string payment_method
    string payment_status
    int transaction_id
  }
  reviews {
    int id
    int booking_id
    int user_id
    int driver_id
    string rating
    string comment
  }
  notifications {
    int id
    int user_id
    string title
    string message
    string is_read
  }
```
