export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_consents: {
        Row: {
          birth_date: string | null
          created_at: string
          marketing_opt_in: boolean
          marketing_updated_at: string | null
          privacy_version: string | null
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          marketing_opt_in?: boolean
          marketing_updated_at?: string | null
          privacy_version?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          marketing_opt_in?: boolean
          marketing_updated_at?: string | null
          privacy_version?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ad_campaigns: {
        Row: {
          active: boolean
          body: string
          business_id: string | null
          clicks: number
          created_at: string
          created_by: string | null
          cta_label: string
          cta_url: string
          ends_at: string | null
          headline: string
          id: string
          image_url: string | null
          impressions: number
          name: string
          placement: string
          starts_at: string
          target_areas: string[]
          target_fuel: string | null
          target_segment: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string
          business_id?: string | null
          clicks?: number
          created_at?: string
          created_by?: string | null
          cta_label?: string
          cta_url: string
          ends_at?: string | null
          headline: string
          id?: string
          image_url?: string | null
          impressions?: number
          name: string
          placement?: string
          starts_at?: string
          target_areas?: string[]
          target_fuel?: string | null
          target_segment?: string | null
        }
        Update: {
          active?: boolean
          body?: string
          business_id?: string | null
          clicks?: number
          created_at?: string
          created_by?: string | null
          cta_label?: string
          cta_url?: string
          ends_at?: string | null
          headline?: string
          id?: string
          image_url?: string | null
          impressions?: number
          name?: string
          placement?: string
          starts_at?: string
          target_areas?: string[]
          target_fuel?: string | null
          target_segment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_campaigns_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      advert_steps: {
        Row: {
          action: string
          day: string
          member: boolean
          n: number
          source: string
          step: string
        }
        ComputedFields: never
        Insert: {
          action: string
          day: string
          member: boolean
          n?: number
          source: string
          step: string
        }
        Update: {
          action?: string
          day?: string
          member?: boolean
          n?: number
          source?: string
          step?: string
        }
        Relationships: []
      }
      affiliate_deals: {
        Row: {
          active: boolean
          blurb: string
          clicks: number
          created_at: string
          cta: string
          id: string
          image_url: string | null
          partner: string
          placement: string
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          blurb?: string
          clicks?: number
          created_at?: string
          cta?: string
          id?: string
          image_url?: string | null
          partner: string
          placement: string
          sort_order?: number
          title: string
          url: string
        }
        Update: {
          active?: boolean
          blurb?: string
          clicks?: number
          created_at?: string
          cta?: string
          id?: string
          image_url?: string | null
          partner?: string
          placement?: string
          sort_order?: number
          title?: string
          url?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          calls: number
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          day?: string
          user_id: string
        }
        Update: {
          calls?: number
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      announcement_views: {
        Row: {
          announcement_id: string
          clicked: boolean
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          clicked?: boolean
          seen_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          clicked?: boolean
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_views_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      announcements: {
        Row: {
          active: boolean
          audience: string
          body: string
          created_at: string
          created_by: string | null
          cta_label: string | null
          cta_url: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          kind: string
          release_version: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          audience?: string
          body: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          release_version?: string | null
          starts_at?: string
          title: string
        }
        Update: {
          active?: boolean
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          release_version?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      answers: {
        Row: {
          body: string
          created_at: string
          id: string
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          question_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      app_feedback: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          page: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          message: string
          page?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          page?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      approved_vehicle_make_aliases: {
        Row: {
          alias_key: string
          make_name: string
        }
        ComputedFields: never
        Insert: {
          alias_key: string
          make_name: string
        }
        Update: {
          alias_key?: string
          make_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "approved_vehicle_make_aliases_make_name_fkey"
            columns: ["make_name"]
            isOneToOne: false
            referencedRelation: "approved_vehicle_makes"
            referencedColumns: ["name"]
          },
        ]
      }
      approved_vehicle_makes: {
        Row: {
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          name: string
          sort_order: number
        }
        Update: {
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      billing_customers: {
        Row: {
          created_at: string
          stripe_customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          stripe_customer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          stripe_customer_id?: string
          user_id?: string
        }
        Relationships: []
      }
      breaker_parts: {
        Row: {
          created_at: string
          details: string | null
          id: string
          listing_id: string
          name: string
          price: number | null
          sold_at: string | null
          sort: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id: string
          name: string
          price?: number | null
          sold_at?: string | null
          sort?: number
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string
          name?: string
          price?: number | null
          sold_at?: string | null
          sort?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "breaker_parts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      business_appeals: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          message: string
          ref_id: string
          ref_kind: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          message: string
          ref_id: string
          ref_kind: string
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          message?: string
          ref_id?: string
          ref_kind?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_appeals_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_appeals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "business_appeals_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_approval_log: {
        Row: {
          actor_id: string | null
          business_id: string
          created_at: string
          from_status: string | null
          id: string
          kind: string
          reason: string | null
          ref_id: string | null
          ref_kind: string | null
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          business_id: string
          created_at?: string
          from_status?: string | null
          id?: string
          kind?: string
          reason?: string | null
          ref_id?: string | null
          ref_kind?: string | null
          to_status?: string | null
        }
        Update: {
          actor_id?: string | null
          business_id?: string
          created_at?: string
          from_status?: string | null
          id?: string
          kind?: string
          reason?: string | null
          ref_id?: string | null
          ref_kind?: string | null
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_approval_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "business_approval_log_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_flags: {
        Row: {
          business_id: string
          created_at: string
          detail: string
          id: string
          kind: string
          note: string | null
          review_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          detail?: string
          id?: string
          kind: string
          note?: string | null
          review_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          detail?: string
          id?: string
          kind?: string
          note?: string | null
          review_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_flags_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_flags_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "business_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_flags_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_follows: {
        Row: {
          business_id: string
          created_at: string
          follower_user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          follower_user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          follower_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_follows_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_follows_follower_user_id_fkey"
            columns: ["follower_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_foundation_backup_20261115: {
        Row: {
          address: string | null
          category: string | null
          contact_name: string | null
          covers_areas: string[] | null
          created_at: string | null
          description: string | null
          email: string | null
          id: string | null
          logo_url: string | null
          name: string | null
          opening_hours: Json | null
          owner_user_id: string | null
          phone: string | null
          postcode_district: string | null
          promoted_until: string | null
          rating_avg: number | null
          reports_count: number | null
          reviews_count: number | null
          services: string[] | null
          status: string | null
          town: string | null
          verified: boolean | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          contact_name?: string | null
          covers_areas?: string[] | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          opening_hours?: Json | null
          owner_user_id?: string | null
          phone?: string | null
          postcode_district?: string | null
          promoted_until?: string | null
          rating_avg?: number | null
          reports_count?: number | null
          reviews_count?: number | null
          services?: string[] | null
          status?: string | null
          town?: string | null
          verified?: boolean | null
          website?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          contact_name?: string | null
          covers_areas?: string[] | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          opening_hours?: Json | null
          owner_user_id?: string | null
          phone?: string | null
          postcode_district?: string | null
          promoted_until?: string | null
          rating_avg?: number | null
          reports_count?: number | null
          reviews_count?: number | null
          services?: string[] | null
          status?: string | null
          town?: string | null
          verified?: boolean | null
          website?: string | null
        }
        Relationships: []
      }
      business_photo_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          photo_id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          photo_id: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          photo_id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_photo_reports_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "business_photos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_photo_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_photos: {
        Row: {
          business_id: string
          caption: string
          created_at: string
          id: string
          position: number
          review_id: string | null
          review_status: string
          source: string
          uploaded_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          caption?: string
          created_at?: string
          id?: string
          position?: number
          review_id?: string | null
          review_status?: string
          source?: string
          uploaded_by?: string | null
          url: string
        }
        Update: {
          business_id?: string
          caption?: string
          created_at?: string
          id?: string
          position?: number
          review_id?: string | null
          review_status?: string
          source?: string
          uploaded_by?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_photos_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_photos_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "business_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_reports: {
        Row: {
          business_id: string
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_reviews: {
        Row: {
          admin_cleared: boolean
          body: string
          business_id: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          hidden_reason: string | null
          id: string
          owner_replied_at: string | null
          owner_reply: string | null
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_cleared?: boolean
          body?: string
          business_id: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          owner_replied_at?: string | null
          owner_reply?: string | null
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_cleared?: boolean
          body?: string
          business_id?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          owner_replied_at?: string | null
          owner_reply?: string | null
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_reviews_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "business_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_revisions: {
        Row: {
          business_id: string
          id: string
          proposed: NonNullable<Json>
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          proposed: NonNullable<Json>
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          business_id?: string
          id?: string
          proposed?: NonNullable<Json>
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_revisions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_revisions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "business_revisions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_tier_requests: {
        Row: {
          business_id: string
          created_at: string
          id: string
          reason: string | null
          requested_by: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          reason?: string | null
          requested_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          requested_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_tier_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_tier_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "business_tier_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_trust_backup_20261115: {
        Row: {
          id: string | null
          rating_avg: number | null
          reports_count: number | null
          reviews_count: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          rating_avg?: number | null
          reports_count?: number | null
          reviews_count?: number | null
        }
        Update: {
          id?: string | null
          rating_avg?: number | null
          reports_count?: number | null
          reviews_count?: number | null
        }
        Relationships: []
      }
      businesses: {
        Row: {
          address: string | null
          appeal_message: string | null
          appeal_used: boolean
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          booking_url: string | null
          category: string
          contact_name: string | null
          coverage_url: string | null
          covers_areas: string[]
          created_at: string
          description: string
          email: string | null
          excluded_areas: string[]
          id: string
          legacy_approved: boolean
          legacy_approved_at: string | null
          logo_url: string | null
          name: string
          opening_hours: Json | null
          owner_user_id: string | null
          phone: string | null
          postcode_district: string | null
          promoted_until: string | null
          rating_avg: number
          rating_score: number
          reports_count: number
          review_reason: string | null
          reviews_count: number
          serves_nationwide: boolean
          service_mode: string
          services: string[]
          status: string
          submitted_at: string | null
          suspended_at: string | null
          suspended_reason: string | null
          tier: string
          town: string | null
          trust_level: string
          verified: boolean
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          appeal_message?: string | null
          appeal_used?: boolean
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          booking_url?: string | null
          category: string
          contact_name?: string | null
          coverage_url?: string | null
          covers_areas?: string[]
          created_at?: string
          description?: string
          email?: string | null
          excluded_areas?: string[]
          id?: string
          legacy_approved?: boolean
          legacy_approved_at?: string | null
          logo_url?: string | null
          name: string
          opening_hours?: Json | null
          owner_user_id?: string | null
          phone?: string | null
          postcode_district?: string | null
          promoted_until?: string | null
          rating_avg?: number
          rating_score?: number
          reports_count?: number
          review_reason?: string | null
          reviews_count?: number
          serves_nationwide?: boolean
          service_mode?: string
          services?: string[]
          status?: string
          submitted_at?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tier?: string
          town?: string | null
          trust_level?: string
          verified?: boolean
          website?: string | null
        }
        Update: {
          address?: string | null
          appeal_message?: string | null
          appeal_used?: boolean
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          booking_url?: string | null
          category?: string
          contact_name?: string | null
          coverage_url?: string | null
          covers_areas?: string[]
          created_at?: string
          description?: string
          email?: string | null
          excluded_areas?: string[]
          id?: string
          legacy_approved?: boolean
          legacy_approved_at?: string | null
          logo_url?: string | null
          name?: string
          opening_hours?: Json | null
          owner_user_id?: string | null
          phone?: string | null
          postcode_district?: string | null
          promoted_until?: string | null
          rating_avg?: number
          rating_score?: number
          reports_count?: number
          review_reason?: string | null
          reviews_count?: number
          serves_nationwide?: boolean
          service_mode?: string
          services?: string[]
          status?: string
          submitted_at?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tier?: string
          town?: string | null
          trust_level?: string
          verified?: boolean
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "businesses_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      campaign_visits: {
        Row: {
          campaign: string
          day: string
          source: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          campaign: string
          day?: string
          source: string
          visits?: number
        }
        Update: {
          campaign?: string
          day?: string
          source?: string
          visits?: number
        }
        Relationships: []
      }
      car_battle_votes: {
        Row: {
          created_at: string
          id: string
          loser_car_id: string
          voted_on: string
          voter_id: string
          winner_car_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          loser_car_id: string
          voted_on?: string
          voter_id: string
          winner_car_id: string
        }
        Update: {
          created_at?: string
          id?: string
          loser_car_id?: string
          voted_on?: string
          voter_id?: string
          winner_car_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_battle_votes_loser_car_id_fkey"
            columns: ["loser_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_battle_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "car_battle_votes_winner_car_id_fkey"
            columns: ["winner_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      car_catalog_links: {
        Row: {
          car_id: string
          created_at: string
          derivative_id: string | null
          id: string
          model_id: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          derivative_id?: string | null
          id?: string
          model_id: string
        }
        Update: {
          car_id?: string
          created_at?: string
          derivative_id?: string | null
          id?: string
          model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_catalog_links_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_catalog_links_derivative_id_fkey"
            columns: ["derivative_id"]
            isOneToOne: false
            referencedRelation: "vehicle_derivatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_catalog_links_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "vehicle_models"
            referencedColumns: ["id"]
          },
        ]
      }
      car_faults: {
        Row: {
          car_id: string
          cost_source_url: string | null
          created_at: string
          description: string | null
          id: string
          last_checked: string | null
          source: Database["public"]["Enums"]["fault_source"]
          source_url: string | null
          title: string
          typical_cost_high: number | null
          typical_cost_low: number | null
          upvotes: number
        }
        ComputedFields: never
        Insert: {
          car_id: string
          cost_source_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          last_checked?: string | null
          source?: Database["public"]["Enums"]["fault_source"]
          source_url?: string | null
          title: string
          typical_cost_high?: number | null
          typical_cost_low?: number | null
          upvotes?: number
        }
        Update: {
          car_id?: string
          cost_source_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          last_checked?: string | null
          source?: Database["public"]["Enums"]["fault_source"]
          source_url?: string | null
          title?: string
          typical_cost_high?: number | null
          typical_cost_low?: number | null
          upvotes?: number
        }
        Relationships: [
          {
            foreignKeyName: "car_faults_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      car_meets: {
        Row: {
          address: string | null
          cancelled_at: string | null
          cover_url: string | null
          created_at: string
          description: string
          ends_at: string | null
          going_count: number
          id: string
          interested_count: number
          latitude: number | null
          location_name: string
          longitude: number | null
          organizer_id: string
          reminder_sent_at: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cancelled_at?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          going_count?: number
          id?: string
          interested_count?: number
          latitude?: number | null
          location_name: string
          longitude?: number | null
          organizer_id: string
          reminder_sent_at?: string | null
          starts_at: string
          title: string
        }
        Update: {
          address?: string | null
          cancelled_at?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          going_count?: number
          id?: string
          interested_count?: number
          latitude?: number | null
          location_name?: string
          longitude?: number | null
          organizer_id?: string
          reminder_sent_at?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_meets_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      car_of_the_week: {
        Row: {
          crowned_at: string
          garage_car_id: string
          week_start: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          crowned_at?: string
          garage_car_id: string
          week_start: string
          wins: number
        }
        Update: {
          crowned_at?: string
          garage_car_id?: string
          week_start?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "car_of_the_week_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      car_reminders_sent: {
        Row: {
          due_date: string
          garage_car_id: string
          kind: string
          sent_at: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          due_date: string
          garage_car_id: string
          kind: string
          sent_at?: string
          stage: string
        }
        Update: {
          due_date?: string
          garage_car_id?: string
          kind?: string
          sent_at?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_reminders_sent_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      cars: {
        Row: {
          body_type: string | null
          created_at: string
          engine_options: NonNullable<Json>
          generation: string
          generation_slug: string | null
          id: string
          make: string
          make_slug: string | null
          model: string
          model_slug: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["car_status"]
          summary: string | null
          year_end: number | null
          year_start: number | null
        }
        ComputedFields: never
        Insert: {
          body_type?: string | null
          created_at?: string
          engine_options?: NonNullable<Json>
          generation: string
          generation_slug?: never
          id?: string
          make: string
          make_slug?: never
          model: string
          model_slug?: never
          source_url?: string | null
          status?: Database["public"]["Enums"]["car_status"]
          summary?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Update: {
          body_type?: string | null
          created_at?: string
          engine_options?: NonNullable<Json>
          generation?: string
          generation_slug?: never
          id?: string
          make?: string
          make_slug?: never
          model?: string
          model_slug?: never
          source_url?: string | null
          status?: Database["public"]["Enums"]["car_status"]
          summary?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Relationships: []
      }
      challenges: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          ends_on: string
          id: string
          prize: string | null
          sponsor_name: string | null
          sponsor_url: string | null
          starts_on: string
          tag: string
          title: string
          winner_post_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          ends_on: string
          id?: string
          prize?: string | null
          sponsor_name?: string | null
          sponsor_url?: string | null
          starts_on: string
          tag: string
          title: string
          winner_post_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          ends_on?: string
          id?: string
          prize?: string | null
          sponsor_name?: string | null
          sponsor_url?: string | null
          starts_on?: string
          tag?: string
          title?: string
          winner_post_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "challenges_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "challenges_winner_post_id_fkey"
            columns: ["winner_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      charge_requests: {
        Row: {
          car: string
          connector: string
          created_at: string
          emergency: boolean
          expires_at: string | null
          host_id: string
          id: string
          message: string | null
          range_miles: number | null
          rating: number | null
          requester_id: string
          review: string | null
          shared_location: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          car: string
          connector: string
          created_at?: string
          emergency?: boolean
          expires_at?: string | null
          host_id: string
          id?: string
          message?: string | null
          range_miles?: number | null
          rating?: number | null
          requester_id: string
          review?: string | null
          shared_location?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          car?: string
          connector?: string
          created_at?: string
          emergency?: boolean
          expires_at?: string | null
          host_id?: string
          id?: string
          message?: string | null
          range_miles?: number | null
          rating?: number | null
          requester_id?: string
          review?: string | null
          shared_location?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "charge_requests_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "charge_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      charger_hosts: {
        Row: {
          connector: string
          cost: string
          created_at: string
          discoverable: boolean
          district: string
          fits: string
          kw: number
          lat: number
          lng: number
          mode: string
          notes: string | null
          paused: boolean
          price_note: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connector?: string
          cost?: string
          created_at?: string
          discoverable?: boolean
          district: string
          fits?: string
          kw?: number
          lat: number
          lng: number
          mode?: string
          notes?: string | null
          paused?: boolean
          price_note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          connector?: string
          cost?: string
          created_at?: string
          discoverable?: boolean
          district?: string
          fits?: string
          kw?: number
          lat?: number
          lng?: number
          mode?: string
          notes?: string | null
          paused?: boolean
          price_note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "charger_hosts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      charger_reports: {
        Row: {
          charger_id: string
          connector: string | null
          created_at: string
          id: string
          outcome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charger_id: string
          connector?: string | null
          created_at?: string
          id?: string
          outcome: string
          user_id: string
        }
        Update: {
          charger_id?: string
          connector?: string | null
          created_at?: string
          id?: string
          outcome?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "charger_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      charger_searches: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      community_groups: {
        Row: {
          allow_sales: boolean
          cover_url: string | null
          created_at: string
          description: string
          entry_rule: string
          icon_url: string | null
          id: string
          join_policy: string
          make_name: string | null
          member_count: number
          model_name: string | null
          name: string
          owner_id: string
          post_policy: string
          require_rules_agreement: boolean
          rules: string
          slug: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          allow_sales?: boolean
          cover_url?: string | null
          created_at?: string
          description?: string
          entry_rule?: string
          icon_url?: string | null
          id?: string
          join_policy?: string
          make_name?: string | null
          member_count?: number
          model_name?: string | null
          name: string
          owner_id: string
          post_policy?: string
          require_rules_agreement?: boolean
          rules?: string
          slug: string
          visibility?: string
        }
        Update: {
          allow_sales?: boolean
          cover_url?: string | null
          created_at?: string
          description?: string
          entry_rule?: string
          icon_url?: string | null
          id?: string
          join_policy?: string
          make_name?: string | null
          member_count?: number
          model_name?: string | null
          name?: string
          owner_id?: string
          post_policy?: string
          require_rules_agreement?: boolean
          rules?: string
          slug?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_groups_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      content_link_visits: {
        Row: {
          day: string
          kind: string
          target_id: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          day?: string
          kind: string
          target_id: string
          visits?: number
        }
        Update: {
          day?: string
          kind?: string
          target_id?: string
          visits?: number
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["post_report_status"]
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["post_report_status"]
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["post_report_status"]
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      content_shares: {
        Row: {
          day: string
          kind: string
          sharer_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          kind: string
          sharer_id: string
          target_id: string
        }
        Update: {
          day?: string
          kind?: string
          sharer_id?: string
          target_id?: string
        }
        Relationships: []
      }
      conversation_preferences: {
        Row: {
          cleared_at: string | null
          conversation_id: string
          muted: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cleared_at?: string | null
          conversation_id: string
          muted?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          cleared_at?: string | null
          conversation_id?: string
          muted?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_preferences_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      daily_active_members: {
        Row: {
          day: string
          members: number
        }
        ComputedFields: never
        Insert: {
          day: string
          members?: number
        }
        Update: {
          day?: string
          members?: number
        }
        Relationships: []
      }
      daily_finds: {
        Row: {
          created_at: string
          day: string
          listing_id: string
          note: string | null
          picked_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          listing_id: string
          note?: string | null
          picked_by?: string | null
        }
        Update: {
          created_at?: string
          day?: string
          listing_id?: string
          note?: string | null
          picked_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_finds_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      founding_members: {
        Row: {
          joined_at: string
          number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          number: number
          user_id: string
        }
        Update: {
          joined_at?: string
          number?: number
          user_id?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: Database["public"]["Enums"]["friendship_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          requester_id: string
          status?: Database["public"]["Enums"]["friendship_status"]
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          requester_id?: string
          status?: Database["public"]["Enums"]["friendship_status"]
        }
        Relationships: [
          {
            foreignKeyName: "friendships_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      garage_car_dislikes: {
        Row: {
          created_at: string
          garage_car_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          garage_car_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          garage_car_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_car_dislikes_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_car_dislikes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      garage_car_follows: {
        Row: {
          created_at: string
          garage_car_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          garage_car_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          garage_car_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_car_follows_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_car_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      garage_car_likes: {
        Row: {
          created_at: string
          garage_car_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          garage_car_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          garage_car_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_car_likes_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_car_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      garage_car_photos: {
        Row: {
          created_at: string
          garage_car_id: string
          id: string
          photo_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          garage_car_id: string
          id?: string
          photo_url: string
        }
        Update: {
          created_at?: string
          garage_car_id?: string
          id?: string
          photo_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_car_photos_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_cars: {
        Row: {
          battle_losses: number
          battle_wins: number
          bio: string | null
          car_id: string | null
          catalog_derivative_id: string | null
          catalog_make_id: string | null
          catalog_model_id: string | null
          catalog_powertrain_id: string | null
          color: string | null
          created_at: string
          dislikes_count: number
          engine: string | null
          followers_count: number
          fuel_type: Database["public"]["Enums"]["fuel_type"] | null
          generation: string | null
          horsepower: number | null
          id: string
          last_rank: number | null
          likes_count: number
          make: string
          mileage: number | null
          model: string
          mot_due: string | null
          nickname: string
          ownership_end_reason: string | null
          ownership_status: Database["public"]["Enums"]["garage_car_ownership_status"]
          photo_url: string | null
          reminders_enabled: boolean
          spec: string | null
          tax_due: string | null
          transmission: Database["public"]["Enums"]["transmission_type"] | null
          trim: string | null
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          battle_losses?: number
          battle_wins?: number
          bio?: string | null
          car_id?: string | null
          catalog_derivative_id?: string | null
          catalog_make_id?: string | null
          catalog_model_id?: string | null
          catalog_powertrain_id?: string | null
          color?: string | null
          created_at?: string
          dislikes_count?: number
          engine?: string | null
          followers_count?: number
          fuel_type?: Database["public"]["Enums"]["fuel_type"] | null
          generation?: string | null
          horsepower?: number | null
          id?: string
          last_rank?: number | null
          likes_count?: number
          make: string
          mileage?: number | null
          model: string
          mot_due?: string | null
          nickname: string
          ownership_end_reason?: string | null
          ownership_status?: Database["public"]["Enums"]["garage_car_ownership_status"]
          photo_url?: string | null
          reminders_enabled?: boolean
          spec?: string | null
          tax_due?: string | null
          transmission?: Database["public"]["Enums"]["transmission_type"] | null
          trim?: string | null
          user_id: string
          year?: number | null
        }
        Update: {
          battle_losses?: number
          battle_wins?: number
          bio?: string | null
          car_id?: string | null
          catalog_derivative_id?: string | null
          catalog_make_id?: string | null
          catalog_model_id?: string | null
          catalog_powertrain_id?: string | null
          color?: string | null
          created_at?: string
          dislikes_count?: number
          engine?: string | null
          followers_count?: number
          fuel_type?: Database["public"]["Enums"]["fuel_type"] | null
          generation?: string | null
          horsepower?: number | null
          id?: string
          last_rank?: number | null
          likes_count?: number
          make?: string
          mileage?: number | null
          model?: string
          mot_due?: string | null
          nickname?: string
          ownership_end_reason?: string | null
          ownership_status?: Database["public"]["Enums"]["garage_car_ownership_status"]
          photo_url?: string | null
          reminders_enabled?: boolean
          spec?: string | null
          tax_due?: string | null
          transmission?: Database["public"]["Enums"]["transmission_type"] | null
          trim?: string | null
          user_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_cars_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_cars_catalog_derivative_id_fkey"
            columns: ["catalog_derivative_id"]
            isOneToOne: false
            referencedRelation: "vehicle_derivatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_cars_catalog_make_id_fkey"
            columns: ["catalog_make_id"]
            isOneToOne: false
            referencedRelation: "vehicle_makes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_cars_catalog_model_id_fkey"
            columns: ["catalog_model_id"]
            isOneToOne: false
            referencedRelation: "vehicle_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_cars_catalog_powertrain_id_fkey"
            columns: ["catalog_powertrain_id"]
            isOneToOne: false
            referencedRelation: "vehicle_powertrains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_cars_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      garage_mods: {
        Row: {
          category: Database["public"]["Enums"]["mod_category"] | null
          created_at: string
          description: string | null
          garage_car_id: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["mod_category"] | null
          created_at?: string
          description?: string | null
          garage_car_id: string
          id?: string
          title: string
        }
        Update: {
          category?: Database["public"]["Enums"]["mod_category"] | null
          created_at?: string
          description?: string | null
          garage_car_id?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_mods_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      group_join_answers: {
        Row: {
          agreed_rules: boolean
          answers: NonNullable<Json>
          created_at: string
          group_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreed_rules?: boolean
          answers?: NonNullable<Json>
          created_at?: string
          group_id: string
          user_id: string
        }
        Update: {
          agreed_rules?: boolean
          answers?: NonNullable<Json>
          created_at?: string
          group_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_join_answers_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "community_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_join_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          requested_at: string
          role: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          requested_at?: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          requested_at?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "community_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      group_questions: {
        Row: {
          created_at: string
          group_id: string
          id: string
          kind: string
          position: number
          prompt: string
          required_answer: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          kind: string
          position?: number
          prompt: string
          required_answer?: string | null
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          kind?: string
          position?: number
          prompt?: string
          required_answer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_questions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "community_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      home_charger_reviews: {
        Row: {
          body: string
          charger_slug: string
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          charger_slug: string
          created_at?: string
          id?: string
          rating: number
          user_id?: string
        }
        Update: {
          body?: string
          charger_slug?: string
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          created_at: string
          invitee_id: string
          inviter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invitee_id: string
          inviter_id: string
        }
        Update: {
          created_at?: string
          invitee_id?: string
          inviter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invites_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      listing_auctions: {
        Row: {
          listing_id: string
          reserve_price: number | null
          top_bidder_id: string | null
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          reserve_price?: number | null
          top_bidder_id?: string | null
          winner_id?: string | null
        }
        Update: {
          listing_id?: string
          reserve_price?: number | null
          top_bidder_id?: string | null
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_auctions_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_bids: {
        Row: {
          amount: number
          bidder_id: string
          created_at: string
          id: string
          listing_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bidder_id: string
          created_at?: string
          id?: string
          listing_id: string
        }
        Update: {
          amount?: number
          bidder_id?: string
          created_at?: string
          id?: string
          listing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_bids_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_end_reasons: {
        Row: {
          created_at: string
          listing_id: string
          note: string | null
          reason: string
          remind_at: string | null
          reminded_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          note?: string | null
          reason: string
          remind_at?: string | null
          reminded_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          note?: string | null
          reason?: string
          remind_at?: string | null
          reminded_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_end_reasons_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_offers: {
        Row: {
          amount: number
          buyer_id: string
          counter_amount: number | null
          created_at: string
          final_amount: number | null
          id: string
          listing_id: string
          message: string
          seller_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          buyer_id: string
          counter_amount?: number | null
          created_at?: string
          final_amount?: number | null
          id?: string
          listing_id: string
          message?: string
          seller_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          buyer_id?: string
          counter_amount?: number | null
          created_at?: string
          final_amount?: number | null
          id?: string
          listing_id?: string
          message?: string
          seller_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_offers_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "listing_offers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_offers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      listing_swap_prefs: {
        Row: {
          avoid: NonNullable<Json>
          avoid_fuels: string[]
          cash: string | null
          confirmed_at: string
          listing_id: string
          max_mileage: number | null
          min_year: number | null
          need_fuels: string[]
          need_gearbox: string | null
          prefer_gearbox: string | null
          user_id: string
          wants: NonNullable<Json>
          wording: string | null
        }
        ComputedFields: never
        Insert: {
          avoid?: NonNullable<Json>
          avoid_fuels?: string[]
          cash?: string | null
          confirmed_at?: string
          listing_id: string
          max_mileage?: number | null
          min_year?: number | null
          need_fuels?: string[]
          need_gearbox?: string | null
          prefer_gearbox?: string | null
          user_id: string
          wants?: NonNullable<Json>
          wording?: string | null
        }
        Update: {
          avoid?: NonNullable<Json>
          avoid_fuels?: string[]
          cash?: string | null
          confirmed_at?: string
          listing_id?: string
          max_mileage?: number | null
          min_year?: number | null
          need_fuels?: string[]
          need_gearbox?: string | null
          prefer_gearbox?: string | null
          user_id?: string
          wants?: NonNullable<Json>
          wording?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_swap_prefs_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_views: {
        Row: {
          listing_id: string
          viewed_on: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          viewed_on?: string
          viewer_id: string
        }
        Update: {
          listing_id?: string
          viewed_on?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_views_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      listings: {
        Row: {
          auction_ends_at: string | null
          auction_settled_at: string | null
          bid_count: number
          body_type: string | null
          breaking: boolean
          business_id: string | null
          buyer_id: string | null
          car_condition: string | null
          car_id: string | null
          co2_gkm: number | null
          collection_available: boolean
          colour: string | null
          created_at: string
          current_bid: number | null
          damage_marks: NonNullable<Json>
          description: string | null
          doors: number | null
          engine_size_cc: number | null
          featured_until: string | null
          fuel_type: string | null
          garage_car_id: string | null
          has_reserve: boolean
          headline: string | null
          id: string
          insurance_group: number | null
          item_condition: string | null
          known_issues: string | null
          location_area: string | null
          location_district: string | null
          location_lat: number | null
          location_lng: number | null
          make: string | null
          mileage: number | null
          model: string | null
          modified: boolean | null
          mot_expiry: string | null
          mpg: number | null
          open_to_offers: boolean
          open_to_swaps: boolean
          part_category: string | null
          photos: string[]
          postage_available: boolean
          postage_price: number | null
          power_bhp: number | null
          previous_owners: number | null
          previous_price: number | null
          price: number | null
          price_changed_at: string | null
          recent_work: string | null
          reserve_met: boolean
          sale_format: string
          saves_count: number
          seats: number | null
          seller_type: string
          service_history: string | null
          show_car_stats: boolean
          start_price: number | null
          status: string
          swap_wanted: string | null
          title: string
          transmission: string | null
          type: Database["public"]["Enums"]["listing_type"]
          ulez_compliant: boolean | null
          user_id: string
          v5c_present: boolean | null
          views_count: number
          year: number | null
        }
        ComputedFields: never
        Insert: {
          auction_ends_at?: string | null
          auction_settled_at?: string | null
          bid_count?: number
          body_type?: string | null
          breaking?: boolean
          business_id?: string | null
          buyer_id?: string | null
          car_condition?: string | null
          car_id?: string | null
          co2_gkm?: number | null
          collection_available?: boolean
          colour?: string | null
          created_at?: string
          current_bid?: number | null
          damage_marks?: NonNullable<Json>
          description?: string | null
          doors?: number | null
          engine_size_cc?: number | null
          featured_until?: string | null
          fuel_type?: string | null
          garage_car_id?: string | null
          has_reserve?: boolean
          headline?: string | null
          id?: string
          insurance_group?: number | null
          item_condition?: string | null
          known_issues?: string | null
          location_area?: string | null
          location_district?: string | null
          location_lat?: number | null
          location_lng?: number | null
          make?: string | null
          mileage?: number | null
          model?: string | null
          modified?: boolean | null
          mot_expiry?: string | null
          mpg?: number | null
          open_to_offers?: boolean
          open_to_swaps?: boolean
          part_category?: string | null
          photos?: string[]
          postage_available?: boolean
          postage_price?: number | null
          power_bhp?: number | null
          previous_owners?: number | null
          previous_price?: number | null
          price?: number | null
          price_changed_at?: string | null
          recent_work?: string | null
          reserve_met?: boolean
          sale_format?: string
          saves_count?: number
          seats?: number | null
          seller_type?: string
          service_history?: string | null
          show_car_stats?: boolean
          start_price?: number | null
          status?: string
          swap_wanted?: string | null
          title: string
          transmission?: string | null
          type?: Database["public"]["Enums"]["listing_type"]
          ulez_compliant?: boolean | null
          user_id: string
          v5c_present?: boolean | null
          views_count?: number
          year?: number | null
        }
        Update: {
          auction_ends_at?: string | null
          auction_settled_at?: string | null
          bid_count?: number
          body_type?: string | null
          breaking?: boolean
          business_id?: string | null
          buyer_id?: string | null
          car_condition?: string | null
          car_id?: string | null
          co2_gkm?: number | null
          collection_available?: boolean
          colour?: string | null
          created_at?: string
          current_bid?: number | null
          damage_marks?: NonNullable<Json>
          description?: string | null
          doors?: number | null
          engine_size_cc?: number | null
          featured_until?: string | null
          fuel_type?: string | null
          garage_car_id?: string | null
          has_reserve?: boolean
          headline?: string | null
          id?: string
          insurance_group?: number | null
          item_condition?: string | null
          known_issues?: string | null
          location_area?: string | null
          location_district?: string | null
          location_lat?: number | null
          location_lng?: number | null
          make?: string | null
          mileage?: number | null
          model?: string | null
          modified?: boolean | null
          mot_expiry?: string | null
          mpg?: number | null
          open_to_offers?: boolean
          open_to_swaps?: boolean
          part_category?: string | null
          photos?: string[]
          postage_available?: boolean
          postage_price?: number | null
          power_bhp?: number | null
          previous_owners?: number | null
          previous_price?: number | null
          price?: number | null
          price_changed_at?: string | null
          recent_work?: string | null
          reserve_met?: boolean
          sale_format?: string
          saves_count?: number
          seats?: number | null
          seller_type?: string
          service_history?: string | null
          show_car_stats?: boolean
          start_price?: number | null
          status?: string
          swap_wanted?: string | null
          title?: string
          transmission?: string | null
          type?: Database["public"]["Enums"]["listing_type"]
          ulez_compliant?: boolean | null
          user_id?: string
          v5c_present?: boolean | null
          views_count?: number
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "listings_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_partners: {
        Row: {
          active: boolean
          clicks_count: number
          created_at: string
          cta: string
          id: string
          image_url: string | null
          name: string
          placement: string
          sort_order: number
          tagline: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          clicks_count?: number
          created_at?: string
          cta?: string
          id?: string
          image_url?: string | null
          name: string
          placement?: string
          sort_order?: number
          tagline?: string
          url: string
        }
        Update: {
          active?: boolean
          clicks_count?: number
          created_at?: string
          cta?: string
          id?: string
          image_url?: string | null
          name?: string
          placement?: string
          sort_order?: number
          tagline?: string
          url?: string
        }
        Relationships: []
      }
      meet_attendees: {
        Row: {
          created_at: string
          meet_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          meet_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          meet_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meet_attendees_meet_id_fkey"
            columns: ["meet_id"]
            isOneToOne: false
            referencedRelation: "car_meets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meet_attendees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      member_areas: {
        Row: {
          home_area: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          home_area: string
          updated_at?: string
          user_id: string
        }
        Update: {
          home_area?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_areas_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          image_path: string | null
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          image_path?: string | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          image_path?: string | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      news_likes: {
        Row: {
          created_at: string
          news_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          news_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          news_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_likes_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      news_posts: {
        Row: {
          active: boolean
          body: string
          created_at: string
          created_by: string | null
          cta_label: string | null
          cta_url: string | null
          id: string
          likes_count: number
          media: string[]
          published_at: string
          sponsored: boolean
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          likes_count?: number
          media?: string[]
          published_at?: string
          sponsored?: boolean
          topic: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          likes_count?: number
          media?: string[]
          published_at?: string
          sponsored?: boolean
          topic?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_posts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          muted_kinds: string[]
          quiet_hours: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          muted_kinds?: string[]
          quiet_hours?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          muted_kinds?: string[]
          quiet_hours?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          actor_id: string
          created_at: string
          garage_car_id: string | null
          group_id: string | null
          id: string
          kind: string
          message: string | null
          post_id: string | null
          question_id: string | null
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          actor_id: string
          created_at?: string
          garage_car_id?: string | null
          group_id?: string | null
          id?: string
          kind: string
          message?: string | null
          post_id?: string | null
          question_id?: string | null
          read_at?: string | null
          user_id: string
        }
        Update: {
          action_url?: string | null
          actor_id?: string
          created_at?: string
          garage_car_id?: string | null
          group_id?: string | null
          id?: string
          kind?: string
          message?: string | null
          post_id?: string | null
          question_id?: string | null
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_garage_car_id_fkey"
            columns: ["garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "community_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      page_time_counts: {
        Row: {
          area: string
          day: string
          member: boolean
          secs: number
        }
        ComputedFields: never
        Insert: {
          area: string
          day: string
          member: boolean
          secs?: number
        }
        Update: {
          area?: string
          day?: string
          member?: boolean
          secs?: number
        }
        Relationships: []
      }
      page_view_counts: {
        Row: {
          area: string
          day: string
          hour: number
          member: boolean
          source: string
          views: number
        }
        ComputedFields: never
        Insert: {
          area: string
          day: string
          hour: number
          member: boolean
          source: string
          views?: number
        }
        Update: {
          area?: string
          day?: string
          hour?: number
          member?: boolean
          source?: string
          views?: number
        }
        Relationships: []
      }
      paid_products: {
        Row: {
          active: boolean
          billing: string
          code: string
          description: string
          feature_days: number | null
          founding_price_pence: number | null
          kind: string
          name: string
          price_pence: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing: string
          code: string
          description?: string
          feature_days?: number | null
          founding_price_pence?: number | null
          kind: string
          name: string
          price_pence: number
          sort_order?: number
        }
        Update: {
          active?: boolean
          billing?: string
          code?: string
          description?: string
          feature_days?: number | null
          founding_price_pence?: number | null
          kind?: string
          name?: string
          price_pence?: number
          sort_order?: number
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_pence: number
          created_at: string
          currency: string
          id: string
          product_code: string
          status: string
          stripe_payment_intent: string | null
          stripe_ref: string
          target_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_pence: number
          created_at?: string
          currency?: string
          id?: string
          product_code: string
          status?: string
          stripe_payment_intent?: string | null
          stripe_ref: string
          target_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount_pence?: number
          created_at?: string
          currency?: string
          id?: string
          product_code?: string
          status?: string
          stripe_payment_intent?: string | null
          stripe_ref?: string
          target_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          likes_count: number
          parent_id: string | null
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      post_images: {
        Row: {
          created_at: string
          id: string
          image_url: string
          position: number
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          position?: number
          post_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          position?: number
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_images_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_impressions: {
        Row: {
          post_id: string
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          seen_at?: string
          user_id: string
        }
        Update: {
          post_id?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_impressions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      post_poll_options: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          label: string
          position: number
          post_id: string
          votes_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          label: string
          position: number
          post_id: string
          votes_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          label?: string
          position?: number
          post_id?: string
          votes_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_poll_options_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_poll_votes: {
        Row: {
          created_at: string
          option_id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_id: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "post_poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      post_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          post_id: string | null
          reason: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["post_report_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          post_id?: string | null
          reason: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["post_report_status"]
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          post_id?: string | null
          reason?: Database["public"]["Enums"]["post_report_reason"]
          reported_user_id?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["post_report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "post_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "post_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "post_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      posts: {
        Row: {
          audience: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id: string | null
          category: Database["public"]["Enums"]["post_category"]
          comments_count: number
          created_at: string
          edited_at: string | null
          group_id: string | null
          has_poll: boolean
          id: string
          image_url: string | null
          issue_fix: string | null
          issue_status: string | null
          issue_system: string | null
          last_resolve_prompt_at: string | null
          likes_count: number
          listing_id: string | null
          moderation_status: string
          posted_as_garage_car_id: string | null
          reaction_counts: NonNullable<Json>
          repost_of_id: string | null
          reposts_count: number
          resolve_prompts: number
          resolved_at: string | null
          spotted_garage_car_id: string | null
          tagged_engine: string | null
          tagged_make: string | null
          tagged_model: string | null
          tagged_year: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id?: string | null
          category?: Database["public"]["Enums"]["post_category"]
          comments_count?: number
          created_at?: string
          edited_at?: string | null
          group_id?: string | null
          has_poll?: boolean
          id?: string
          image_url?: string | null
          issue_fix?: string | null
          issue_status?: string | null
          issue_system?: string | null
          last_resolve_prompt_at?: string | null
          likes_count?: number
          listing_id?: string | null
          moderation_status?: string
          posted_as_garage_car_id?: string | null
          reaction_counts?: NonNullable<Json>
          repost_of_id?: string | null
          reposts_count?: number
          resolve_prompts?: number
          resolved_at?: string | null
          spotted_garage_car_id?: string | null
          tagged_engine?: string | null
          tagged_make?: string | null
          tagged_model?: string | null
          tagged_year?: number | null
          user_id: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["post_audience"]
          body?: string
          car_id?: string | null
          category?: Database["public"]["Enums"]["post_category"]
          comments_count?: number
          created_at?: string
          edited_at?: string | null
          group_id?: string | null
          has_poll?: boolean
          id?: string
          image_url?: string | null
          issue_fix?: string | null
          issue_status?: string | null
          issue_system?: string | null
          last_resolve_prompt_at?: string | null
          likes_count?: number
          listing_id?: string | null
          moderation_status?: string
          posted_as_garage_car_id?: string | null
          reaction_counts?: NonNullable<Json>
          repost_of_id?: string | null
          reposts_count?: number
          resolve_prompts?: number
          resolved_at?: string | null
          spotted_garage_car_id?: string | null
          tagged_engine?: string | null
          tagged_make?: string | null
          tagged_model?: string | null
          tagged_year?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "community_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_posted_as_garage_car_id_fkey"
            columns: ["posted_as_garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_repost_of_id_fkey"
            columns: ["repost_of_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_spotted_garage_car_id_fkey"
            columns: ["spotted_garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_follows: {
        Row: {
          created_at: string
          followed_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followed_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followed_id?: string
          follower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_follows_followed_id_fkey"
            columns: ["followed_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_views: {
        Row: {
          created_at: string
          viewed_on: string
          viewed_user_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          viewed_on?: string
          viewed_user_id: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          viewed_on?: string
          viewed_user_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_views_viewed_user_id_fkey"
            columns: ["viewed_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          active_garage_car_id: string | null
          avatar_url: string | null
          bio: string | null
          business_account: boolean
          cover_photo_url: string | null
          created_at: string
          current_streak: number
          favourite_makes: string[]
          id: string
          last_active_on: string | null
          longest_streak: number
          moderated_at: string | null
          moderated_by: string | null
          moderation_note: string | null
          onboarded_at: string | null
          persona: Database["public"]["Enums"]["profile_persona"]
          role: Database["public"]["Enums"]["profile_role"]
          social_facebook: string | null
          social_instagram: string | null
          social_snapchat: string | null
          social_tiktok: string | null
          social_x: string | null
          social_youtube: string | null
          user_id: string
          username: string
          verified_type: string | null
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          active_garage_car_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          business_account?: boolean
          cover_photo_url?: string | null
          created_at?: string
          current_streak?: number
          favourite_makes?: string[]
          id?: string
          last_active_on?: string | null
          longest_streak?: number
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string | null
          onboarded_at?: string | null
          persona?: Database["public"]["Enums"]["profile_persona"]
          role?: Database["public"]["Enums"]["profile_role"]
          social_facebook?: string | null
          social_instagram?: string | null
          social_snapchat?: string | null
          social_tiktok?: string | null
          social_x?: string | null
          social_youtube?: string | null
          user_id: string
          username: string
          verified_type?: string | null
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          active_garage_car_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          business_account?: boolean
          cover_photo_url?: string | null
          created_at?: string
          current_streak?: number
          favourite_makes?: string[]
          id?: string
          last_active_on?: string | null
          longest_streak?: number
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string | null
          onboarded_at?: string | null
          persona?: Database["public"]["Enums"]["profile_persona"]
          role?: Database["public"]["Enums"]["profile_role"]
          social_facebook?: string | null
          social_instagram?: string | null
          social_snapchat?: string | null
          social_tiktok?: string | null
          social_x?: string | null
          social_youtube?: string | null
          user_id?: string
          username?: string
          verified_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_active_garage_car_id_fkey"
            columns: ["active_garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      protected_post_terms: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          id: string
          match_type: Database["public"]["Enums"]["protected_term_match"]
          term: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          id?: string
          match_type?: Database["public"]["Enums"]["protected_term_match"]
          term: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          match_type?: Database["public"]["Enums"]["protected_term_match"]
          term?: string
        }
        Relationships: [
          {
            foreignKeyName: "protected_post_terms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      push_prefs: {
        Row: {
          limit_likes: boolean
          limit_nudges: boolean
          quiet_hours: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          limit_likes?: boolean
          limit_nudges?: boolean
          quiet_hours?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          limit_likes?: boolean
          limit_nudges?: boolean
          quiet_hours?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      questions: {
        Row: {
          body: string | null
          car_id: string
          created_at: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          car_id: string
          created_at?: string
          id?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          car_id?: string
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          review_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          review_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          review_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "business_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_cars: {
        Row: {
          car_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          car_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_cars_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_listings: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_listings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_listings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      saved_posts: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      saved_search_hits: {
        Row: {
          created_at: string
          listing_id: string
          search_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          search_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          search_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_search_hits_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_search_hits_search_id_fkey"
            columns: ["search_id"]
            isOneToOne: false
            referencedRelation: "saved_searches"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          alerts: boolean
          created_at: string
          filters: NonNullable<Json>
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerts?: boolean
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name: string
          user_id: string
        }
        Update: {
          alerts?: boolean
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_searches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      schema_features: {
        Row: {
          applied_at: string
          name: string
          version: number
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          name: string
          version: number
        }
        Update: {
          applied_at?: string
          name?: string
          version?: number
        }
        Relationships: []
      }
      seller_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          listing_id: string | null
          reason: string
          reporter_id: string
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          listing_id?: string | null
          reason: string
          reporter_id: string
          seller_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          listing_id?: string | null
          reason?: string
          reporter_id?: string
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "seller_reports_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      seller_reviews: {
        Row: {
          body: string
          created_at: string
          id: string
          listing_id: string
          rating: number
          reviewer_id: string
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          listing_id: string
          rating: number
          reviewer_id: string
          seller_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          listing_id?: string
          rating?: number
          reviewer_id?: string
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_reviews_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "seller_reviews_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      shop_products: {
        Row: {
          active: boolean
          clicks: number
          created_at: string
          id: string
          image_url: string | null
          price_pence: number | null
          shop_id: string
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          clicks?: number
          created_at?: string
          id?: string
          image_url?: string | null
          price_pence?: number | null
          shop_id: string
          sort_order?: number
          title: string
          url: string
        }
        Update: {
          active?: boolean
          clicks?: number
          created_at?: string
          id?: string
          image_url?: string | null
          price_pence?: number | null
          shop_id?: string
          sort_order?: number
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_products_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          categories: string[]
          created_at: string
          description: string
          id: string
          logo_url: string | null
          made_in_uk: boolean
          name: string
          owner_user_id: string | null
          promoted_until: string | null
          slug: string
          status: string
          tagline: string
          website: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          made_in_uk?: boolean
          name: string
          owner_user_id?: string | null
          promoted_until?: string | null
          slug: string
          status?: string
          tagline?: string
          website: string
        }
        Update: {
          categories?: string[]
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          made_in_uk?: boolean
          name?: string
          owner_user_id?: string | null
          promoted_until?: string | null
          slug?: string
          status?: string
          tagline?: string
          website?: string
        }
        Relationships: []
      }
      signup_sources: {
        Row: {
          campaign: string | null
          created_at: string
          landing: string | null
          medium: string | null
          source: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          created_at?: string
          landing?: string | null
          medium?: string | null
          source?: string | null
          user_id: string
        }
        Update: {
          campaign?: string | null
          created_at?: string
          landing?: string | null
          medium?: string | null
          source?: string | null
          user_id?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          area: string
          day: string
          first_seen: string
          join_pages: number | null
          joined_at: string | null
          landing: string
          last_seen: string
          member: boolean
          pages: number
          source: string
          tab: string
        }
        ComputedFields: never
        Insert: {
          area: string
          day?: string
          first_seen?: string
          join_pages?: number | null
          joined_at?: string | null
          landing: string
          last_seen?: string
          member?: boolean
          pages?: number
          source: string
          tab: string
        }
        Update: {
          area?: string
          day?: string
          first_seen?: string
          join_pages?: number | null
          joined_at?: string | null
          landing?: string
          last_seen?: string
          member?: boolean
          pages?: number
          source?: string
          tab?: string
        }
        Relationships: []
      }
      store_orders: {
        Row: {
          admin_note: string
          created_at: string
          delivery_pence: number
          email: string | null
          id: string
          items: NonNullable<Json>
          paid_at: string | null
          shipping_address: Json | null
          shipping_name: string | null
          status: string
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          subtotal_pence: number
          total_pence: number
          tracking_carrier: string | null
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          created_at?: string
          delivery_pence?: number
          email?: string | null
          id?: string
          items: NonNullable<Json>
          paid_at?: string | null
          shipping_address?: Json | null
          shipping_name?: string | null
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal_pence: number
          total_pence: number
          tracking_carrier?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string
          created_at?: string
          delivery_pence?: number
          email?: string | null
          id?: string
          items?: NonNullable<Json>
          paid_at?: string | null
          shipping_address?: Json | null
          shipping_name?: string | null
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal_pence?: number
          total_pence?: number
          tracking_carrier?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      store_products: {
        Row: {
          active: boolean
          brand: string
          category: string
          created_at: string
          delivery_estimate: string
          delivery_pence: number
          description: string
          fits_makes: string[]
          fulfilment: string
          id: string
          images: string[]
          price_pence: number
          slug: string
          sold_count: number
          sort_order: number
          stock: number | null
          title: string
          was_price_pence: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string
          category: string
          created_at?: string
          delivery_estimate?: string
          delivery_pence?: number
          description?: string
          fits_makes?: string[]
          fulfilment?: string
          id?: string
          images?: string[]
          price_pence: number
          slug: string
          sold_count?: number
          sort_order?: number
          stock?: number | null
          title: string
          was_price_pence?: number | null
        }
        Update: {
          active?: boolean
          brand?: string
          category?: string
          created_at?: string
          delivery_estimate?: string
          delivery_pence?: number
          description?: string
          fits_makes?: string[]
          fulfilment?: string
          id?: string
          images?: string[]
          price_pence?: number
          slug?: string
          sold_count?: number
          sort_order?: number
          stock?: number | null
          title?: string
          was_price_pence?: number | null
        }
        Relationships: []
      }
      store_suppliers: {
        Row: {
          cost_pence: number | null
          notes: string
          product_id: string
          supplier: string
          supplier_sku: string
          supplier_url: string | null
        }
        ComputedFields: never
        Insert: {
          cost_pence?: number | null
          notes?: string
          product_id: string
          supplier?: string
          supplier_sku?: string
          supplier_url?: string | null
        }
        Update: {
          cost_pence?: number | null
          notes?: string
          product_id?: string
          supplier?: string
          supplier_sku?: string
          supplier_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_suppliers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          caption: string | null
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          user_id: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type: string
          media_url: string
          user_id: string
          views_count?: number
        }
        Update: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          user_id?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "stories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      story_views: {
        Row: {
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          product_code: string
          status: string
          stripe_subscription_id: string
          target_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          product_code: string
          status: string
          stripe_subscription_id: string
          target_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          product_code?: string
          status?: string
          stripe_subscription_id?: string
          target_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      swap_deals: {
        Row: {
          cash_amount: number
          created_at: string
          id: string
          listing_id: string
          meet_date: string | null
          note: string
          offered_details: string
          offered_garage_car_id: string | null
          offered_listing_id: string | null
          offered_photo: string | null
          offered_title: string
          owner_agreed_at: string | null
          owner_done_at: string | null
          owner_id: string
          proposer_agreed_at: string | null
          proposer_done_at: string | null
          proposer_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cash_amount?: number
          created_at?: string
          id?: string
          listing_id: string
          meet_date?: string | null
          note?: string
          offered_details?: string
          offered_garage_car_id?: string | null
          offered_listing_id?: string | null
          offered_photo?: string | null
          offered_title: string
          owner_agreed_at?: string | null
          owner_done_at?: string | null
          owner_id: string
          proposer_agreed_at?: string | null
          proposer_done_at?: string | null
          proposer_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cash_amount?: number
          created_at?: string
          id?: string
          listing_id?: string
          meet_date?: string | null
          note?: string
          offered_details?: string
          offered_garage_car_id?: string | null
          offered_listing_id?: string | null
          offered_photo?: string | null
          offered_title?: string
          owner_agreed_at?: string | null
          owner_done_at?: string | null
          owner_id?: string
          proposer_agreed_at?: string | null
          proposer_done_at?: string | null
          proposer_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "swap_deals_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_deals_offered_garage_car_id_fkey"
            columns: ["offered_garage_car_id"]
            isOneToOne: false
            referencedRelation: "garage_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_deals_offered_listing_id_fkey"
            columns: ["offered_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_deals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "swap_deals_proposer_id_fkey"
            columns: ["proposer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      swap_ratings: {
        Row: {
          body: string
          created_at: string
          deal_id: string
          id: string
          rated_id: string
          rater_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          deal_id: string
          id?: string
          rated_id: string
          rater_id: string
          rating: number
        }
        Update: {
          body?: string
          created_at?: string
          deal_id?: string
          id?: string
          rated_id?: string
          rater_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "swap_ratings_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "swap_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_ratings_rated_id_fkey"
            columns: ["rated_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "swap_ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      swap_suggestion_events: {
        Row: {
          count: number
          day: string
          event: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day?: string
          event: string
        }
        Update: {
          count?: number
          day?: string
          event?: string
        }
        Relationships: []
      }
      team_broadcasts: {
        Row: {
          audience: string
          body: string
          created_at: string
          id: string
          link: string | null
          make: string | null
          recipients: number
          sent_by: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          id?: string
          link?: string | null
          make?: string | null
          recipients?: number
          sent_by?: string | null
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          make?: string | null
          recipients?: number
          sent_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_broadcasts_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      team_messages: {
        Row: {
          body: string
          broadcast_id: string | null
          created_at: string
          from_team: boolean
          id: string
          link: string | null
          member_id: string
          read_at: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          broadcast_id?: string | null
          created_at?: string
          from_team: boolean
          id?: string
          link?: string | null
          member_id: string
          read_at?: string | null
          sender_id?: string | null
        }
        Update: {
          body?: string
          broadcast_id?: string | null
          created_at?: string
          from_team?: boolean
          id?: string
          link?: string | null
          member_id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_messages_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "team_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      team_preferences: {
        Row: {
          member_id: string
          mute_group: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          mute_group?: boolean
          updated_at?: string
        }
        Update: {
          member_id?: string
          mute_group?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_preferences_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge: string
          earned_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge: string
          earned_at?: string
          user_id: string
        }
        Update: {
          badge?: string
          earned_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      vehicle_derivatives: {
        Row: {
          created_at: string
          id: string
          model_id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          model_id: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          model_id?: string
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_derivatives_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "vehicle_models"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_make_segments: {
        Row: {
          make: string
          segment: string
        }
        ComputedFields: never
        Insert: {
          make: string
          segment: string
        }
        Update: {
          make?: string
          segment?: string
        }
        Relationships: []
      }
      vehicle_makes: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      vehicle_models: {
        Row: {
          created_at: string
          id: string
          make_id: string
          name: string
          slug: string
          source_generic_model: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          make_id: string
          name: string
          slug: string
          source_generic_model: string
        }
        Update: {
          created_at?: string
          id?: string
          make_id?: string
          name?: string
          slug?: string
          source_generic_model?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_models_make_id_fkey"
            columns: ["make_id"]
            isOneToOne: false
            referencedRelation: "vehicle_makes"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_powertrains: {
        Row: {
          created_at: string
          current_vehicle_count: number
          derivative_id: string
          engine_size_bands: string[]
          engine_sizes_cc: number[]
          fuel_type: string
          fuel_type_code: string
          id: string
          licensed_count: number
          sorn_count: number
          source_period: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_vehicle_count?: number
          derivative_id: string
          engine_size_bands?: string[]
          engine_sizes_cc?: number[]
          fuel_type: string
          fuel_type_code: string
          id: string
          licensed_count?: number
          sorn_count?: number
          source_period: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_vehicle_count?: number
          derivative_id?: string
          engine_size_bands?: string[]
          engine_sizes_cc?: number[]
          fuel_type?: string
          fuel_type_code?: string
          id?: string
          licensed_count?: number
          sorn_count?: number
          source_period?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_powertrains_derivative_id_fkey"
            columns: ["derivative_id"]
            isOneToOne: false
            referencedRelation: "vehicle_derivatives"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_recaps: {
        Row: {
          created_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_recaps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_terms: {
        Args: { p_marketing?: boolean; p_privacy: string; p_terms: string }
        Returns: string
      }
      account_analytics: {
        Args: Record<PropertyKey, never>
        Returns: {
          comments_received_30d: number
          followers_total: number
          following_total: number
          likes_received_30d: number
          new_followers_30d: number
          posts_total: number
          profile_views_30d: number
          profile_views_7d: number
        }[]
      }
      admin_advert_steps: { Args: { p_days?: number }; Returns: Json }
      admin_ai_usage: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_analytics: { Args: { p_days?: number }; Returns: Json }
      admin_analytics_timing: { Args: { p_days?: number }; Returns: Json }
      admin_campaign_stats: {
        Args: { p_days?: number }
        Returns: {
          campaign: string
          signups: number
          source: string
          visits: number
        }[]
      }
      admin_confirm_legacy_business: {
        Args: { p_id: string }
        Returns: undefined
      }
      admin_content_reports: { Args: { p_status?: string }; Returns: Json }
      admin_delete_account: { Args: { p_member: string }; Returns: undefined }
      admin_launch_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_listing_end_reasons: {
        Args: { p_days?: number }
        Returns: {
          adverts: number
          notes: string[]
          reason: string
        }[]
      }
      admin_money_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_people_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          adverts_live: number
          campaign: string
          chats: number
          garage_cars: number
          invited_by: string
          landing: string
          last_message_at: string
          last_sign_in_at: string
          messages_30d: number
          messages_7d: number
          messages_total: number
          posts: number
          source: string
          user_id: string
        }[]
      }
      admin_push_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          devices: number
          last_added: string
          member_id: string
        }[]
      }
      admin_resolve_appeal: {
        Args: { p_appeal: string; p_decision: string; p_note?: string }
        Returns: undefined
      }
      admin_resolve_flag: {
        Args: { p_decision: string; p_flag: string; p_note?: string }
        Returns: undefined
      }
      admin_resolve_photo_report: {
        Args: { p_decision: string; p_report: string }
        Returns: undefined
      }
      admin_resolve_review_report: {
        Args: { p_decision: string; p_note?: string; p_report: string }
        Returns: undefined
      }
      admin_review_business: {
        Args: { p_decision: string; p_id: string; p_reason?: string }
        Returns: undefined
      }
      admin_review_content_report: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      admin_review_photo: {
        Args: { p_decision: string; p_photo: string }
        Returns: undefined
      }
      admin_review_revision: {
        Args: { p_decision: string; p_reason?: string; p_revision: string }
        Returns: undefined
      }
      admin_review_tier_request: {
        Args: { p_decision: string; p_reason?: string; p_request: string }
        Returns: undefined
      }
      admin_set_daily_find: {
        Args: { p_listing: string; p_note?: string }
        Returns: undefined
      }
      admin_swap_suggestion_stats: {
        Args: { p_days?: number }
        Returns: {
          event: string
          total: number
        }[]
      }
      admin_top_inviters: {
        Args: { p_days?: number }
        Returns: {
          avatar_url: string
          joined: number
          username: string
        }[]
      }
      admin_waiting_first_posts: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          kind: string
          snippet: string
        }[]
      }
      ads_for_me: {
        Args: { for_placement?: string; result_limit?: number }
        Returns: {
          body: string
          business_id: string
          business_name: string
          business_rating: number
          business_reviews: number
          business_verified: boolean
          cta_label: string
          cta_url: string
          headline: string
          id: string
          image_url: string
        }[]
      }
      ai_take_credit: { Args: { p_user: string }; Returns: string }
      announcement_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          announcement_id: string
          clicked: number
          seen: number
        }[]
      }
      appeal_business: {
        Args: { p_id: string; p_message: string }
        Returns: undefined
      }
      appeal_decision: {
        Args: {
          p_business: string
          p_message: string
          p_ref_id: string
          p_ref_kind: string
        }
        Returns: string
      }
      auction_bids: {
        Args: { target_listing: string }
        Returns: {
          amount: number
          bidder_label: string
          created_at: string
          is_me: boolean
        }[]
      }
      auction_counterparty: {
        Args: { target_listing: string }
        Returns: string
      }
      award_my_badges: { Args: Record<PropertyKey, never>; Returns: string[] }
      billing_mark_refunded: { Args: { p_intent: string }; Returns: undefined }
      billing_record_payment: {
        Args: {
          p_amount: number
          p_currency: string
          p_intent: string
          p_product: string
          p_ref: string
          p_target: string
          p_user: string
        }
        Returns: boolean
      }
      billing_save_customer: {
        Args: { p_customer: string; p_user: string }
        Returns: undefined
      }
      billing_upsert_subscription: {
        Args: {
          p_cancel_at_end: boolean
          p_period_end: string
          p_product: string
          p_status: string
          p_subscription: string
          p_target: string
          p_user: string
        }
        Returns: undefined
      }
      business_activity: { Args: { p_business: string }; Returns: Json }
      business_chat_inbox: {
        Args: { p_thread?: string }
        Returns: {
          blocked_by_me: boolean
          business_email: string
          business_id: string
          business_logo: string
          business_name: string
          business_phone: string
          can_send: boolean
          customer_avatar: string
          customer_name: string
          last_at: string
          last_body: string
          last_side: string
          thread_id: string
          unread_count: number
          viewer_side: string
        }[]
      }
      business_chat_messages: {
        Args: {
          p_before?: string
          p_before_id?: string
          p_limit?: number
          p_thread: string
        }
        Returns: {
          body: string
          created_at: string
          id: string
          mine: boolean
          read_at: string
          sent_as: string
        }[]
      }
      business_chat_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_chat_unread_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      business_discovery_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_follower_count: { Args: { p_business: string }; Returns: number }
      business_foundation_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_notifications_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_service_areas_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_service_categories: {
        Args: { p_services: string[] }
        Returns: string[]
      }
      business_trust_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      charge_host_reviews: {
        Args: { p_host: string }
        Returns: {
          created_at: string
          id: string
          rating: number
          review: string
          reviewer_avatar: string
          reviewer_username: string
        }[]
      }
      charger_reports_ready: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      charger_status: {
        Args: { p_ids: string[] }
        Returns: {
          charger_id: string
          last_worked_at: string
          latest_at: string
          latest_outcome: string
          problems_24h: number
          reports_7d: number
          top_problem: string
          worked_24h: number
        }[]
      }
      check_my_rank_changes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      claim_invite: { Args: { p_inviter: string }; Returns: boolean }
      claim_push_dispatch: {
        Args: { p_notification_id: string; p_token: string }
        Returns: boolean
      }
      common_issues: {
        Args: { for_make: string; for_model?: string }
        Returns: {
          issue_system: string
          latest_post_id: string
          reports: number
          resolved: number
        }[]
      }
      community_charger_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          ev_drivers: number
          helped: number
          hosts: number
        }[]
      }
      community_feed: {
        Args: {
          filter_car?: string
          filter_category?: string
          filter_scope?: string
          page_offset?: number
        }
        Returns: {
          audience: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id: string | null
          category: Database["public"]["Enums"]["post_category"]
          comments_count: number
          created_at: string
          edited_at: string | null
          group_id: string | null
          has_poll: boolean
          id: string
          image_url: string | null
          issue_fix: string | null
          issue_status: string | null
          issue_system: string | null
          last_resolve_prompt_at: string | null
          likes_count: number
          listing_id: string | null
          moderation_status: string
          posted_as_garage_car_id: string | null
          reaction_counts: NonNullable<Json>
          repost_of_id: string | null
          reposts_count: number
          resolve_prompts: number
          resolved_at: string | null
          spotted_garage_car_id: string | null
          tagged_engine: string | null
          tagged_make: string | null
          tagged_model: string | null
          tagged_year: number | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      crown_car_of_the_week: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      daily_find: {
        Args: Record<PropertyKey, never>
        Returns: {
          day: string
          listing_id: string
          note: string
        }[]
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      for_you_feed: {
        Args: { filter_category?: string; page_offset?: number }
        Returns: {
          audience: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id: string | null
          category: Database["public"]["Enums"]["post_category"]
          comments_count: number
          created_at: string
          edited_at: string | null
          group_id: string | null
          has_poll: boolean
          id: string
          image_url: string | null
          issue_fix: string | null
          issue_status: string | null
          issue_system: string | null
          last_resolve_prompt_at: string | null
          likes_count: number
          listing_id: string | null
          moderation_status: string
          posted_as_garage_car_id: string | null
          reaction_counts: NonNullable<Json>
          repost_of_id: string | null
          reposts_count: number
          resolve_prompts: number
          resolved_at: string | null
          spotted_garage_car_id: string | null
          tagged_engine: string | null
          tagged_make: string | null
          tagged_model: string | null
          tagged_year: number | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      founding_spots_left: { Args: Record<PropertyKey, never>; Returns: number }
      get_my_swap_prefs: { Args: { p_listing: string }; Returns: Json }
      group_entry_eligibility: {
        Args: { gid: string }
        Returns: {
          eligible: boolean
          reason: string
        }[]
      }
      is_admin: { Args: { check_user_id: string }; Returns: boolean }
      is_plus_member: { Args: { uid: string }; Returns: boolean }
      join_group: {
        Args: { agreed?: boolean; answers?: Json; gid: string }
        Returns: string
      }
      leave_charge_review: {
        Args: { p_rating: number; p_request: string; p_review: string }
        Returns: undefined
      }
      leave_seller_review: {
        Args: {
          review_body?: string
          review_rating: number
          target_listing: string
        }
        Returns: undefined
      }
      listing_buyer_candidates: {
        Args: { target_listing: string }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
        }[]
      }
      make_offer: {
        Args: {
          offer_amount: number
          offer_message?: string
          target_listing: string
        }
        Returns: string
      }
      manage_group_member: {
        Args: { action: string; gid: string; target_user: string }
        Returns: undefined
      }
      mark_business_chat_read: {
        Args: { p_seen: string; p_thread: string }
        Returns: undefined
      }
      mark_tab_joined: { Args: { p_tab: string }; Returns: undefined }
      model_owner_count: {
        Args: { p_make: string; p_model: string }
        Returns: number
      }
      my_auction_status: { Args: { target_listing: string }; Returns: string }
      my_charge_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          car: string
          connector: string
          created_at: string
          emergency: boolean
          expires_at: string
          id: string
          message: string
          other_avatar: string
          other_id: string
          other_username: string
          range_miles: number
          rating: number
          role: string
          shared_location: string
          status: string
        }[]
      }
      my_content_stats: {
        Args: { p_kind: string; p_target: string }
        Returns: Json
      }
      my_invites: { Args: Record<PropertyKey, never>; Returns: Json }
      nearby_charger_hosts: {
        Args: { p_emergency: boolean; p_lat: number; p_lng: number }
        Returns: {
          avatar_url: string
          band: string
          band_order: number
          connector: string
          cost: string
          fits: string
          host_id: string
          kw: number
          mode: string
          notes: string
          price_note: string
          thumbs_up: number
          username: string
        }[]
      }
      nearby_meets: {
        Args: { lat: number; lng: number; radius_km?: number }
        Returns: {
          address: string | null
          cancelled_at: string | null
          cover_url: string | null
          created_at: string
          description: string
          ends_at: string | null
          going_count: number
          id: string
          interested_count: number
          latitude: number | null
          location_name: string
          longitude: number | null
          organizer_id: string
          reminder_sent_at: string | null
          starts_at: string
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "car_meets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      next_car_battle: {
        Args: { exclude_ids?: string[] }
        Returns: {
          battle_losses: number
          battle_wins: number
          id: string
          make: string
          model: string
          nickname: string
          photo_url: string
          user_id: string
          username: string
          year: number
        }[]
      }
      note_swap_suggestion: { Args: { p_event: string }; Returns: undefined }
      nudge_my_waiting_chats: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      place_bid: {
        Args: { bid_amount: number; target_listing: string }
        Returns: Json
      }
      profile_level: {
        Args: { target_user: string }
        Returns: {
          level_floor: number
          level_name: string
          next_level_at: number
          xp: number
        }[]
      }
      propose_swap: {
        Args: {
          cash?: number
          offered_car?: string
          offered_details?: string
          offered_listing?: string
          offered_title: string
          swap_note?: string
          target_listing: string
        }
        Returns: string
      }
      propose_swap_with_photo: {
        Args: {
          cash: number
          offered_car?: string
          offered_details: string
          offered_listing?: string
          offered_photo_url?: string
          offered_title: string
          swap_note: string
          target_listing: string
        }
        Returns: string
      }
      public_profile: {
        Args: { target_username: string }
        Returns: {
          user_id: string
          username: string
        }[]
      }
      public_profile_handles: {
        Args: { max_rows?: number }
        Returns: {
          created_at: string
          username: string
        }[]
      }
      rank_garage_car: { Args: { target_id: string }; Returns: number }
      rank_garage_car_brands: {
        Args: { result_limit?: number; result_offset?: number }
        Returns: {
          car_count: number
          make: string
          net_score: number
          rank: number
          total_dislikes: number
          total_likes: number
        }[]
      }
      rank_garage_car_models: {
        Args: {
          filter_make?: string
          result_limit?: number
          result_offset?: number
        }
        Returns: {
          car_count: number
          make: string
          model: string
          net_score: number
          rank: number
          total_dislikes: number
          total_likes: number
        }[]
      }
      rank_garage_cars: {
        Args: { result_limit?: number; result_offset?: number }
        Returns: {
          dislikes_count: number
          followers_count: number
          id: string
          likes_count: number
          make: string
          model: string
          net_score: number
          nickname: string
          photo_url: string
          rank: number
          user_id: string
          username: string
        }[]
      }
      rate_charge_host: {
        Args: { p_rating: number; p_request: string }
        Returns: undefined
      }
      rate_swap: {
        Args: { review?: string; stars: number; target_deal: string }
        Returns: undefined
      }
      record_ad_event: {
        Args: { event: string; target_ad: string }
        Returns: undefined
      }
      record_advert_step: {
        Args: { p_action: string; p_source: string; p_step: string }
        Returns: undefined
      }
      record_campaign_visit: {
        Args: { p_campaign: string; p_source: string }
        Returns: undefined
      }
      record_consents: {
        Args: {
          born: string
          marketing?: boolean
          privacy_version: string
          terms_version: string
        }
        Returns: string
      }
      record_content_link_visit: {
        Args: { p_kind: string; p_target: string }
        Returns: undefined
      }
      record_content_share: {
        Args: { p_kind: string; p_target: string }
        Returns: undefined
      }
      record_daily_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_streak: number
          longest_streak: number
        }[]
      }
      record_deal_click: { Args: { deal_id: string }; Returns: undefined }
      record_listing_end: {
        Args: { p_listing: string; p_note?: string; p_reason: string }
        Returns: boolean
      }
      record_listing_view: {
        Args: { target_listing: string }
        Returns: undefined
      }
      record_page_view: {
        Args: {
          p_area: string
          p_new_page?: boolean
          p_source: string
          p_tab: string
        }
        Returns: undefined
      }
      record_partner_click: {
        Args: { target_partner: string }
        Returns: undefined
      }
      record_post_impressions: {
        Args: { post_ids: string[] }
        Returns: undefined
      }
      record_profile_view: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      record_shop_click: { Args: { product_id: string }; Returns: undefined }
      reply_to_review: {
        Args: { p_reply: string; p_review: string }
        Returns: undefined
      }
      report_content: {
        Args: {
          p_details?: string
          p_id: string
          p_reason: string
          p_type: string
        }
        Returns: string
      }
      request_business_tier: { Args: { p_id: string }; Returns: undefined }
      request_charge: {
        Args: {
          p_car: string
          p_connector: string
          p_emergency: boolean
          p_host: string
          p_message: string
          p_range: number
        }
        Returns: string
      }
      respond_charge_request: {
        Args: { p_action: string; p_location: string; p_request: string }
        Returns: string
      }
      respond_swap: {
        Args: {
          new_cash?: number
          new_meet?: string
          swap_action: string
          target_deal: string
        }
        Returns: string
      }
      respond_to_offer: {
        Args: {
          new_counter?: number
          offer_action: string
          target_offer: string
        }
        Returns: string
      }
      review_group_post: {
        Args: { decision: string; pid: string }
        Returns: undefined
      }
      revs_feed: {
        Args: { page_offset?: number }
        Returns: {
          audience: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id: string | null
          category: Database["public"]["Enums"]["post_category"]
          comments_count: number
          created_at: string
          edited_at: string | null
          group_id: string | null
          has_poll: boolean
          id: string
          image_url: string | null
          issue_fix: string | null
          issue_status: string | null
          issue_system: string | null
          last_resolve_prompt_at: string | null
          likes_count: number
          listing_id: string | null
          moderation_status: string
          posted_as_garage_car_id: string | null
          reaction_counts: NonNullable<Json>
          repost_of_id: string | null
          reposts_count: number
          resolve_prompts: number
          resolved_at: string | null
          spotted_garage_car_id: string | null
          tagged_engine: string | null
          tagged_make: string | null
          tagged_model: string | null
          tagged_year: number | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      save_my_signup_source: {
        Args: {
          p_campaign: string
          p_landing?: string
          p_medium?: string
          p_source: string
        }
        Returns: boolean
      }
      save_my_swap_prefs: {
        Args: { p_listing: string; p_prefs: Json }
        Returns: boolean
      }
      search_businesses: {
        Args: {
          p_area?: string
          p_categories?: string[]
          p_intent?: string[]
          p_limit?: number
          p_min_rating?: number
          p_offset?: number
          p_open_now?: boolean
          p_query?: string
          p_scope?: string
          p_sort?: string
          p_trusted_only?: boolean
        }
        Returns: {
          address: string
          category: string
          description: string
          id: string
          logo_url: string
          match_tier: number
          name: string
          opening_hours: Json
          postcode_district: string
          promoted: boolean
          rating_avg: number
          rating_score: number
          reviews_count: number
          serves_nationwide: boolean
          services: string[]
          total_count: number
          town: string
          trust_level: string
          verified: boolean
        }[]
      }
      search_businesses_v2: {
        Args: {
          p_all_uk?: boolean
          p_area?: string
          p_categories?: string[]
          p_intent?: string[]
          p_limit?: number
          p_min_rating?: number
          p_offset?: number
          p_open_now?: boolean
          p_query?: string
          p_sort?: string
          p_trusted_only?: boolean
        }
        Returns: {
          address: string
          booking_url: string
          category: string
          coverage: string
          coverage_url: string
          description: string
          id: string
          logo_url: string
          match_tier: number
          name: string
          opening_hours: Json
          phone: string
          photo_url: string
          postcode_district: string
          promoted: boolean
          rating_avg: number
          rating_score: number
          reviews_count: number
          searched_district: string
          serves_nationwide: boolean
          service_mode: string
          services: string[]
          total_count: number
          town: string
          trust_level: string
          verified: boolean
          website: string
        }[]
      }
      search_issue_posts: {
        Args: {
          p_limit?: number
          p_make?: string
          p_model?: string
          p_offset?: number
          p_query?: string
          p_resolved_only?: boolean
          p_system?: string
        }
        Returns: {
          audience: Database["public"]["Enums"]["post_audience"]
          body: string
          car_id: string | null
          category: Database["public"]["Enums"]["post_category"]
          comments_count: number
          created_at: string
          edited_at: string | null
          group_id: string | null
          has_poll: boolean
          id: string
          image_url: string | null
          issue_fix: string | null
          issue_status: string | null
          issue_system: string | null
          last_resolve_prompt_at: string | null
          likes_count: number
          listing_id: string | null
          moderation_status: string
          posted_as_garage_car_id: string | null
          reaction_counts: NonNullable<Json>
          repost_of_id: string | null
          reposts_count: number
          resolve_prompts: number
          resolved_at: string | null
          spotted_garage_car_id: string | null
          tagged_engine: string | null
          tagged_make: string | null
          tagged_model: string | null
          tagged_year: number | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      seller_score: {
        Args: { target_user: string }
        Returns: {
          actioned_reports: number
          listings_count: number
          score: number
        }[]
      }
      seller_stats: {
        Args: { target_seller: string }
        Returns: {
          active_listings: number
          member_since: string
          rating_avg: number
          replies_sampled: number
          reply_minutes: number
          reviews_count: number
          sold_listings: number
        }[]
      }
      send_app_update: {
        Args: { update_message: string; update_url?: string }
        Returns: number
      }
      send_business_chat_message: {
        Args: { p_body: string; p_request: string; p_thread: string }
        Returns: string
      }
      send_due_meet_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_my_car_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_my_relist_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_my_resolve_prompts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_my_weekly_recap: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      set_auction_reserve: {
        Args: { reserve: number; target_listing: string }
        Returns: undefined
      }
      set_business_chat_blocked: {
        Args: { p_blocked: boolean; p_thread: string }
        Returns: undefined
      }
      set_business_suspended: {
        Args: { p_id: string; p_reason?: string; p_suspend: boolean }
        Returns: undefined
      }
      set_listing_buyer: {
        Args: { target_buyer: string; target_listing: string }
        Returns: undefined
      }
      set_listing_cv: {
        Args: {
          p_known_issues: string
          p_listing: string
          p_recent_work: string
        }
        Returns: undefined
      }
      set_marketing_consent: { Args: { opt_in: boolean }; Returns: undefined }
      settle_due_auctions: { Args: Record<PropertyKey, never>; Returns: number }
      start_business_chat: { Args: { p_business: string }; Returns: string }
      store_attach_session: {
        Args: { p_order: string; p_session: string }
        Returns: undefined
      }
      store_create_order: {
        Args: { p_items: Json; p_user: string }
        Returns: Json
      }
      store_mark_paid: {
        Args: {
          p_address: Json
          p_amount: number
          p_email: string
          p_intent: string
          p_name: string
          p_order: string
          p_session: string
        }
        Returns: boolean
      }
      store_mark_refunded: { Args: { p_intent: string }; Returns: undefined }
      submit_business: { Args: { p_id: string }; Returns: undefined }
      submit_business_revision: {
        Args: { p_fields: Json; p_id: string }
        Returns: string
      }
      suggest_swaps: {
        Args: { p_listing: string }
        Returns: {
          cash_note: string
          listing_id: string
          mileage: number
          miles_band: number
          photo: string
          price: number
          score: number
          they_want: string
          title: string
          year: number
          you_want: string
        }[]
      }
      suggested_profiles: {
        Args: { result_limit?: number }
        Returns: {
          avatar_url: string
          followers: number
          reason: string
          user_id: string
          username: string
        }[]
      }
      team_audience_count: {
        Args: { p_audience: string; p_make?: string }
        Returns: number
      }
      team_inbox: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          last_at: string
          last_body: string
          last_from_team: boolean
          member_id: string
          unread: number
          username: string
        }[]
      }
      team_mark_read: { Args: Record<PropertyKey, never>; Returns: undefined }
      team_my_messages: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          created_at: string
          from_team: boolean
          id: string
          link: string
          read_at: string
        }[]
      }
      team_my_preferences: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      team_my_unread: { Args: Record<PropertyKey, never>; Returns: number }
      team_recent_broadcasts: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          body: string
          created_at: string
          id: string
          make: string
          recipients: number
          replies: number
        }[]
      }
      team_reply: { Args: { p_body: string }; Returns: string }
      team_send_direct: {
        Args: { p_body: string; p_link?: string; p_username: string }
        Returns: string
      }
      team_send_group: {
        Args: {
          p_audience: string
          p_body: string
          p_link?: string
          p_make?: string
        }
        Returns: number
      }
      team_set_mute_group: { Args: { p_muted: boolean }; Returns: undefined }
      team_thread: {
        Args: { p_member: string }
        Returns: {
          body: string
          created_at: string
          from_team: boolean
          id: string
          link: string
          read_at: string
          sender_username: string
        }[]
      }
      trending_hashtags: {
        Args: { prefix?: string; result_limit?: number }
        Returns: {
          tag: string
          uses: number
        }[]
      }
      vote_car_battle: {
        Args: { loser: string; winner: string }
        Returns: undefined
      }
      withdraw_business_revision: {
        Args: { p_revision: string }
        Returns: undefined
      }
    }
    Enums: {
      account_status: "active" | "banned" | "removed"
      car_status: "verified" | "unverified"
      fault_source: "ai" | "owner" | "editorial"
      friendship_status: "pending" | "accepted"
      fuel_type: "petrol" | "diesel" | "electric" | "hybrid" | "lpg" | "other"
      garage_car_ownership_status: "current" | "previous"
      listing_type: "car" | "part"
      mod_category:
        | "wheels"
        | "suspension"
        | "exhaust"
        | "intake"
        | "engine"
        | "exterior"
        | "interior"
        | "lighting"
        | "audio"
        | "brakes"
        | "other"
      post_audience: "public" | "friends"
      post_category:
        | "discussion"
        | "diagnostics"
        | "modifications"
        | "bodywork"
        | "maintenance"
        | "showcase"
        | "for_sale"
        | "spotted"
      post_report_reason:
        | "spam"
        | "scam"
        | "sexual_spam"
        | "harassment"
        | "hate"
        | "dangerous"
        | "off_topic"
        | "other"
      post_report_status: "open" | "dismissed" | "actioned"
      profile_persona:
        | "owner"
        | "modifier"
        | "enthusiast"
        | "diy_mechanic"
        | "trader"
      profile_role: "user" | "admin"
      protected_term_match: "word" | "phrase"
      transmission_type: "manual" | "automatic" | "cvt" | "dct" | "other"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["active", "banned", "removed"],
      car_status: ["verified", "unverified"],
      fault_source: ["ai", "owner", "editorial"],
      friendship_status: ["pending", "accepted"],
      fuel_type: ["petrol", "diesel", "electric", "hybrid", "lpg", "other"],
      garage_car_ownership_status: ["current", "previous"],
      listing_type: ["car", "part"],
      mod_category: [
        "wheels",
        "suspension",
        "exhaust",
        "intake",
        "engine",
        "exterior",
        "interior",
        "lighting",
        "audio",
        "brakes",
        "other",
      ],
      post_audience: ["public", "friends"],
      post_category: [
        "discussion",
        "diagnostics",
        "modifications",
        "bodywork",
        "maintenance",
        "showcase",
        "for_sale",
        "spotted",
      ],
      post_report_reason: [
        "spam",
        "scam",
        "sexual_spam",
        "harassment",
        "hate",
        "dangerous",
        "off_topic",
        "other",
      ],
      post_report_status: ["open", "dismissed", "actioned"],
      profile_persona: [
        "owner",
        "modifier",
        "enthusiast",
        "diy_mechanic",
        "trader",
      ],
      profile_role: ["user", "admin"],
      protected_term_match: ["word", "phrase"],
      transmission_type: ["manual", "automatic", "cvt", "dct", "other"],
    },
  },
} as const
