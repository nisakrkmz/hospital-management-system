Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      post 'login', to: 'auth#login'
      resources :hospitals
      resources :departments
      resources :doctors
      resources :patients
      resources :appointments
    end
  end
end
