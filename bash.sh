# Create new Angular project
ng new banking-app-angular20 --standalone --style=scss --routing --skip-tests

# Install dependencies
npm install

# Install additional packages
npm install ngx-toastr @auth0/angular-jwt chart.js ng2-charts bootstrap-icons

# Run the application
ng serve --proxy-config src/proxy.conf.json

# Run tests
ng test

# Run tests with coverage
ng test --code-coverage --watch=false

# Build for production
ng build --prod