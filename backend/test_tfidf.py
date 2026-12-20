from sklearn.feature_extraction.text import TfidfVectorizer
s=[ "high learning rate makes training faster",
    "low learning rate makes training slower",
    "gradient descent minimizes the loss"]
v=TfidfVectorizer()
res=v.fit_transform(s)
print(v.get_feature_names_out())
print(res.toarray())