import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import PetList from '@/pages/PetList'
import PetForm from '@/pages/PetForm'
import PetDetail from '@/pages/PetDetail'
import RecipeCenter from '@/pages/RecipeCenter'
import RecipeCustom from '@/pages/RecipeCustom'
import FeedingCalendar from '@/pages/FeedingCalendar'
import NutritionReport from '@/pages/NutritionReport'
import AdminDashboard from '@/pages/AdminDashboard'
import IngredientAdmin from '@/pages/IngredientAdmin'
import RecipeReview from '@/pages/RecipeReview'
import Layout from '@/components/Layout'
import { useAppStore } from '@/store/useAppStore'

export default function App() {
  const { fetchPets, fetchNotifications } = useAppStore()

  useEffect(() => {
    fetchPets()
    fetchNotifications()
  }, [fetchPets, fetchNotifications])

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <Layout>
              <Dashboard />
            </Layout>
          }
        />
        <Route
          path="/dashboard"
          element={
            <Layout>
              <Dashboard />
            </Layout>
          }
        />
        <Route
          path="/pets"
          element={
            <Layout>
              <PetList />
            </Layout>
          }
        />
        <Route
          path="/pets/new"
          element={
            <Layout>
              <PetForm />
            </Layout>
          }
        />
        <Route
          path="/pets/:id"
          element={
            <Layout>
              <PetDetail />
            </Layout>
          }
        />
        <Route
          path="/pets/:id/edit"
          element={
            <Layout>
              <PetForm />
            </Layout>
          }
        />
        <Route
          path="/recipes"
          element={
            <Layout>
              <RecipeCenter />
            </Layout>
          }
        />
        <Route
          path="/recipes/new"
          element={
            <Layout>
              <RecipeCustom />
            </Layout>
          }
        />
        <Route
          path="/feeding"
          element={
            <Layout>
              <FeedingCalendar />
            </Layout>
          }
        />
        <Route
          path="/report"
          element={
            <Layout>
              <NutritionReport />
            </Layout>
          }
        />
        <Route
          path="/admin"
          element={
            <Layout>
              <AdminDashboard />
            </Layout>
          }
        />
        <Route
          path="/admin/ingredients"
          element={
            <Layout>
              <IngredientAdmin />
            </Layout>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <Layout>
              <RecipeReview />
            </Layout>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
