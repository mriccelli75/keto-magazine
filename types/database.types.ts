
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"articles": {
                  Row: {
                    "author_id": string | null,"body_md": string,"dek": string | null,"hero_image": string | null,"id": string,"published_at": string | null,"search": unknown,"slug": string,"status": string,"tags": (string)[],"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body_md": string,"dek"?: string | null,"hero_image"?: string | null,"id"?: string,"published_at"?: string | null,"search"?: never,"slug": string,"status"?: string,"tags"?: (string)[],"title": string
                  }
                  Update: {
                    "author_id"?: string | null,"body_md"?: string,"dek"?: string | null,"hero_image"?: string | null,"id"?: string,"published_at"?: string | null,"search"?: never,"slug"?: string,"status"?: string,"tags"?: (string)[],"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"collection_items": {
                  Row: {
                    "collection_id": string,"note": string | null,"position": number,"recipe_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"note"?: string | null,"position": number,"recipe_id": string
                  }
                  Update: {
                    "collection_id"?: string,"note"?: string | null,"position"?: number,"recipe_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collection_items_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "collection_items_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"collections": {
                  Row: {
                    "dek": string | null,"id": string,"intro_md": string,"published_at": string | null,"ranked": boolean,"slug": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dek"?: string | null,"id"?: string,"intro_md"?: string,"published_at"?: string | null,"ranked"?: boolean,"slug": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "dek"?: string | null,"id"?: string,"intro_md"?: string,"published_at"?: string | null,"ranked"?: boolean,"slug"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"features": {
                  Row: {
                    "ends_at": string | null,"id": string,"item_id": string,"item_type": string,"pinned": boolean,"slot": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_at"?: string | null,"id"?: string,"item_id": string,"item_type": string,"pinned"?: boolean,"slot": string,"starts_at"?: string
                  }
                  Update: {
                    "ends_at"?: string | null,"id"?: string,"item_id"?: string,"item_type"?: string,"pinned"?: boolean,"slot"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recipes": {
                  Row: {
                    "author": string | null,"cuisine": Database["public"]['Enums']["cuisine"],"dishes": (Database["public"]['Enums']["dish"])[],"first_seen_at": string,"hidden": boolean,"id": string,"image_url": string | null,"last_seen_at": string,"meal_types": (Database["public"]['Enums']["meal_type"])[],"net_carbs_g": number | null,"proteins": (Database["public"]['Enums']["protein"])[],"published_at": string | null,"rating": number | null,"review_count": number,"score": number | null,"search": unknown,"slug": string,"source_id": string | null,"summary": string | null,"title": string,"total_time_min": number | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author"?: string | null,"cuisine"?: Database["public"]['Enums']["cuisine"],"dishes"?: never,"first_seen_at"?: string,"hidden"?: boolean,"id"?: string,"image_url"?: string | null,"last_seen_at"?: string,"meal_types"?: (Database["public"]['Enums']["meal_type"])[],"net_carbs_g"?: number | null,"proteins"?: never,"published_at"?: string | null,"rating"?: number | null,"review_count"?: number,"score"?: number | null,"search"?: never,"slug": string,"source_id"?: string | null,"summary"?: string | null,"title": string,"total_time_min"?: number | null,"url": string
                  }
                  Update: {
                    "author"?: string | null,"cuisine"?: Database["public"]['Enums']["cuisine"],"dishes"?: never,"first_seen_at"?: string,"hidden"?: boolean,"id"?: string,"image_url"?: string | null,"last_seen_at"?: string,"meal_types"?: (Database["public"]['Enums']["meal_type"])[],"net_carbs_g"?: number | null,"proteins"?: never,"published_at"?: string | null,"rating"?: number | null,"review_count"?: number,"score"?: number | null,"search"?: never,"slug"?: string,"source_id"?: string | null,"summary"?: string | null,"title"?: string,"total_time_min"?: number | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipes_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"scrape_runs": {
                  Row: {
                    "errors": Json | null,"finished_at": string | null,"id": string,"items_found": number | null,"items_upserted": number | null,"job": string | null,"started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "errors"?: Json | null,"finished_at"?: string | null,"id"?: string,"items_found"?: number | null,"items_upserted"?: number | null,"job"?: string | null,"started_at"?: string
                  }
                  Update: {
                    "errors"?: Json | null,"finished_at"?: string | null,"id"?: string,"items_found"?: number | null,"items_upserted"?: number | null,"job"?: string | null,"started_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"scraped_urls": {
                  Row: {
                    "detail": string | null,"last_scraped_at": string,"source_id": string,"status": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "detail"?: string | null,"last_scraped_at"?: string,"source_id": string,"status": string,"url": string
                  }
                  Update: {
                    "detail"?: string | null,"last_scraped_at"?: string,"source_id"?: string,"status"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scraped_urls_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"sources": {
                  Row: {
                    "active": boolean,"base_url": string,"carbs_are_net": boolean,"created_at": string,"do_not_scrape": boolean,"id": string,"kind": string,"last_scraped_at": string | null,"name": string,"youtube_channel_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"base_url": string,"carbs_are_net"?: boolean,"created_at"?: string,"do_not_scrape"?: boolean,"id"?: string,"kind": string,"last_scraped_at"?: string | null,"name": string,"youtube_channel_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"base_url"?: string,"carbs_are_net"?: boolean,"created_at"?: string,"do_not_scrape"?: boolean,"id"?: string,"kind"?: string,"last_scraped_at"?: string | null,"name"?: string,"youtube_channel_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"videos": {
                  Row: {
                    "channel_title": string | null,"cuisine": Database["public"]['Enums']["cuisine"],"dishes": (Database["public"]['Enums']["dish"])[],"fetched_at": string,"hidden": boolean,"id": string,"like_count": number | null,"meal_types": (Database["public"]['Enums']["meal_type"])[],"proteins": (Database["public"]['Enums']["protein"])[],"published_at": string | null,"score": number | null,"search": unknown,"source_id": string | null,"thumbnail_url": string | null,"title": string,"view_count": number | null,"youtube_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_title"?: string | null,"cuisine"?: Database["public"]['Enums']["cuisine"],"dishes"?: never,"fetched_at"?: string,"hidden"?: boolean,"id"?: string,"like_count"?: number | null,"meal_types"?: (Database["public"]['Enums']["meal_type"])[],"proteins"?: never,"published_at"?: string | null,"score"?: number | null,"search"?: never,"source_id"?: string | null,"thumbnail_url"?: string | null,"title": string,"view_count"?: number | null,"youtube_id": string
                  }
                  Update: {
                    "channel_title"?: string | null,"cuisine"?: Database["public"]['Enums']["cuisine"],"dishes"?: never,"fetched_at"?: string,"hidden"?: boolean,"id"?: string,"like_count"?: number | null,"meal_types"?: (Database["public"]['Enums']["meal_type"])[],"proteins"?: never,"published_at"?: string | null,"score"?: number | null,"search"?: never,"source_id"?: string | null,"thumbnail_url"?: string | null,"title"?: string,"view_count"?: number | null,"youtube_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "videos_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "scrape_health": {
                  Row: {
                    "error_count": number | null,"first_error": string | null,"items_found": number | null,"items_upserted": number | null,"job": string | null,"seconds": number | null,"started_at": string,"status": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "error_count"?: never,"first_error"?: never,"items_found"?: number | null,"items_upserted"?: number | null,"job"?: string | null,"seconds"?: never,"started_at"?: string | null,"status"?: never
                         }
                        Update: {
                           "error_count"?: never,"first_error"?: never,"items_found"?: number | null,"items_upserted"?: number | null,"job"?: string | null,"seconds"?: never,"started_at"?: string | null,"status"?: never
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "article_search_doc":
{ Args: { "body_md": string,"dek": string,"tags": (string)[],"title": string }; Returns: unknown
                           },
"claim_blog_source":
{ Args: Record<PropertyKey, never>; Returns: {
              "active": boolean,
"base_url": string,
"carbs_are_net": boolean,
"created_at": string,
"do_not_scrape": boolean,
"id": string,
"kind": string,
"last_scraped_at": string | null,
"name": string,
"youtube_channel_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "sources"
        isOneToOne: false
        isSetofReturn: true
      } },
"feature_cover":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"rank_content":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"recipe_search_doc":
{ Args: { "author": string,"cuisine": Database["public"]['Enums']["cuisine"],"summary": string,"title": string }; Returns: unknown
                           },
"save_collection_items":
{ Args: { "p_collection_id": string,"p_items": Json }; Returns: undefined
                           },
"search_articles":
{ Args: { "max_results"?: number,"q": string }; Returns: {
              "dek": string,"hero_image": string,"id": string,"published_at": string,"slug": string,"tags": (string)[],"title": string
            }[]
                           },
"search_recipes":
{ Args: { "max_results"?: number,"q": string }; Returns: {
              "cuisine": Database["public"]['Enums']["cuisine"],"id": string,"image_url": string,"meal_types": (Database["public"]['Enums']["meal_type"])[],"net_carbs_g": number,"rating": number,"review_count": number,"slug": string,"source_name": string,"title": string,"total_time_min": number
            }[]
                           },
"search_videos":
{ Args: { "max_results"?: number,"q": string }; Returns: {
              "channel_title": string,"cuisine": Database["public"]['Enums']["cuisine"],"id": string,"published_at": string,"thumbnail_url": string,"title": string,"view_count": number,"youtube_id": string
            }[]
                           },
"site_search_query":
{ Args: { "q": string }; Returns: unknown
                           },
"title_dishes":
{ Args: { "title": string }; Returns: (Database["public"]['Enums']["dish"])[]
                           },
"title_proteins":
{ Args: { "title": string }; Returns: (Database["public"]['Enums']["protein"])[]
                           },
"video_facets":
{ Args: Record<PropertyKey, never>; Returns: {
              "facet": string,"value": string,"videos": number
            }[]
                           },
"video_search_doc":
{ Args: { "channel_title": string,"cuisine": Database["public"]['Enums']["cuisine"],"title": string }; Returns: unknown
                           }
          }
          Enums: {
            "cuisine": "chinese"|"italian"|"mexican"|"american"|"mediterranean"|"asian"|"other","dish": "pizza"|"pasta"|"tacos"|"casseroles"|"soups"|"salads"|"bowls"|"rice"|"burgers"|"bread","meal_type": "breakfast"|"lunch"|"snack"|"dinner"|"dessert","protein": "chicken"|"beef"|"pork"|"seafood"|"eggs"|"vegetarian"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "cuisine": ["chinese", "italian", "mexican", "american", "mediterranean", "asian", "other"],"dish": ["pizza", "pasta", "tacos", "casseroles", "soups", "salads", "bowls", "rice", "burgers", "bread"],"meal_type": ["breakfast", "lunch", "snack", "dinner", "dessert"],"protein": ["chicken", "beef", "pork", "seafood", "eggs", "vegetarian"]
          }
        }
} as const
